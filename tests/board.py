import secrets, uuid

def run_board(ctx,p,admin,session,post,click,site,worker):
    url=site+'/inquiry-board.html?lang=ko'
    p.goto(url)
    p.click('#write')
    assert p.evaluate("document.activeElement.id")=='nickname'
    pw=f"{secrets.randbelow(1_000_000):06d}"
    p.fill('#nickname','로컬 문의')
    p.fill('#body','sample')
    p.check('#board')
    p.fill('#password',pw)
    p.check('#consent')
    p.click('#submit')
    p.wait_for_selector('.board-row')
    p.fill('#searchName','로컬')
    p.click('#searchBtn')
    p.wait_for_selector('.board-row')
    p.click('.board-row')
    assert p.evaluate("document.activeElement.id")=='lookupPassword'
    p.fill('#lookupPassword',pw)
    p.click('#lookupBtn')
    p.wait_for_selector('#answer')
    assert p.inner_text('#questionText')=='sample'
    click('문의 관리')
    admin.wait_for_selector('#inquiryRows textarea')
    for width in [320,390,430,1280,1440]:
        admin.set_viewport_size(dict(width=width,height=850))
        assert admin.evaluate("document.documentElement.scrollWidth<=innerWidth"),width
    action='inquiries/admin/'
    def rows(offset=0):
        code,result=session(action+'list',{'offset':offset})
        assert code==200
        return result
    row=rows()[0]
    assert 'password_hash' not in row
    ref=dict(id=row['id'],version=row['version'])
    admin.fill('#inquiryRows textarea','answer')
    click('답변 저장')
    admin.locator('#inquiryRows strong').filter(has_text='답변 완료').wait_for()
    assert session(action+'reply',dict(ref,reply='stale'))[0]==409
    assert session(action+'delete',ref)[0]==409
    p.click('#returnList')
    p.locator('.board-row').filter(has_text='답변 완료').click()
    p.fill('#lookupPassword',pw)
    p.click('#lookupBtn')
    p.wait_for_selector('#answer')
    assert p.inner_text('#answerText')=='answer'
    data=dict(nickname='contact',body='contact',call=True,sms=True,phone='01000000000',password=pw,consent=True,listConsent=True,requestKey=str(uuid.uuid4()))
    def guest(endpoint,body):
        return post('inquiries/'+endpoint,body,site)
    create=guest('create',data)
    assert create.status==200
    ref=dict(id=create.json()['id'],version=1)
    assert guest('create',data).json()==create.json()
    assert guest("create",dict(data,body="changed")).status==409
    assert guest('create',dict(data,requestKey=str(uuid.uuid4()))).status==409
    assert guest('create',dict(data,website='trap')).status==400
    assert session(action+'reply',dict(ref,reply='blocked'))[0]==400
    click('문의 관리')
    first=admin.locator('#inquiryRows article').first
    first.filter(has_text='contact').wait_for()
    assert first.locator('textarea').count()==0
    click('처리 완료')
    first.locator('strong').filter(has_text='처리 완료').wait_for()
    assert guest('lookup',dict(id=ref['id'],password=pw)).json()['status']=='handled'
    assert guest('list',dict(search='contact')).json()['rows'][0]['status']=='handled'
    import time
    for _ in range(3): assert guest('lookup',dict(id=ref['id'],password=f"{(int(pw)+1)%1_000_000:06d}")).status==401
    assert guest('lookup',dict(id=ref['id'],password=pw)).status==429
    time.sleep(2.2)
    assert guest('lookup',dict(id=ref['id'],password=pw)).status==200
    assert session(action+'delete',dict(ref,version=2))[0]==200
    assert session(action+'delete',ref)[0]==404
    print('PASS inquiry submit/search/lookup/reply/phone-only, duplicate and conflict')
    click('문의 관리')
    admin.click('#inquiryNext')
    admin.locator('article').filter(has_text='legacy20').get_by_role('button',name='삭제').click()
    admin.locator('#inquiryRows article').nth(19).wait_for()
    assert admin.is_hidden('#inquiryPrev') and len(rows())==20
    print('PASS backoff and final page recovery')
