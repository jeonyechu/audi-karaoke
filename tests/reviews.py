"""Local integration test with disposable Wrangler D1, no Cloudflare account."""
import json, os, secrets, shutil, signal, subprocess, tempfile, time
from pathlib import Path
from urllib.request import urlopen
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parents[1]
site='http://127.0.0.1:8764'
worker='http://127.0.0.1:8765'
wrangler=os.environ.get('WRANGLER','wrangler')
os.environ['WRANGLER_SEND_METRICS']='false'
os.environ['WRANGLER_HIDE_BANNER']='true'
password=secrets.token_hex(28)
with tempfile.TemporaryDirectory() as tmp:
    folder=Path(tmp)
    def node(file,stdin=b''):
        return subprocess.check_output(['node',file],input=stdin,cwd=root/'worker')
    (folder/'seed.sql').write_bytes(node('seed.mjs'))
    (folder/'local.env').write_bytes(b'PASSWORD_HASH='+node('password.mjs',password.encode()))
    def wr(*args):
        return [wrangler,*args,'--local','--persist-to',tmp+'/db']
    for sql in ['schema.sql',tmp+'/seed.sql',tmp+'/seed.sql']:
        subprocess.run(wr('d1','execute','audi-admin','--file',sql),cwd=root/'worker',check=True,stdout=subprocess.DEVNULL)
    env=dict(os.environ,WRANGLER=wrangler)
    for _ in range(2):
        subprocess.run(['node','worker/migrate.mjs','--local',tmp+'/db'],env=env,check=True,cwd=root)
    seed="INSERT INTO inquiries(id,body,wants_call,created,updated) VALUES "+','.join(f"('{i:036d}','legacy{i}',1,{-i},{-i})" for i in range(1,21))
    subprocess.run(wr('d1','execute','audi-admin','--command',seed),cwd=root/'worker',check=True,stdout=subprocess.DEVNULL)
    folder=folder/"public";folder.mkdir()
    for part in ['assets','data','index.html','venue.html','media','en','ja','zh','inquiry-board.html','inquiry.html']:
        (shutil.copytree if (root/part).is_dir() else shutil.copy)(root/part,folder/part)
    js=folder/'assets/js/audi.js'
    for js in (js,folder/'assets/js/inquiry.js'):
        src=js.read_text()
        assert 'https://audi-manager.younhee123451.workers.dev' in src
        js.write_text(src.replace('https://audi-manager.younhee123451.workers.dev',worker))
    web=subprocess.Popen(['python','-m','http.server','8764','--bind','127.0.0.1'],cwd=folder,stderr=subprocess.DEVNULL)
    dev=subprocess.Popen(wr('dev','--var','SITE:'+site,'--port','8765','--env-file',tmp+'/local.env'),cwd=root/'worker',start_new_session=True,stdout=subprocess.DEVNULL)
    try:
        for i in range(50):
            try:
                assert len(json.load(urlopen(worker+'/api/reviews')))==6
                break
            except OSError:time.sleep(.3)
        else: raise RuntimeError('Worker not ready')
        subprocess.run(['node','worker/verify.mjs',worker],cwd=root,input=password.encode(),check=True)
        with sync_playwright() as pw:
            browser=pw.chromium.launch(executable_path=shutil.which('chromium'),args=['--no-sandbox'])
            ctx=browser.new_context(viewport={'width':360,'height':800},has_touch=True)
            ctx.set_default_timeout(4500)
            ctx.route('**/*',lambda r:r.continue_() if r.request.url.startswith((site+'/',worker+'/')) else r.abort())
            def post(action,data,origin=worker):
                return ctx.request.post(worker+'/api/'+action,data=data,headers={'Origin':origin})
            def public():
                return ctx.request.get(worker+'/api/reviews').json()
            assert post('list',{}).status==401
            assert post('list',{},site).status==403
            p=ctx.new_page()
            for lang in ['venue.html','en/','ja/','zh/']:
                p.goto(site+'/'+lang)
                p.wait_for_selector('.regular-review')
                assert p.locator('.regular-review').count()==6 and p.locator('.real-review').count()==3
                assert p.locator('#reviewForm').is_visible()
                assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
            p.goto(site+'/venue.html')
            p.fill('[name=nickname]','테스트')
            p.fill('[name=body]','검증 문구')
            p.select_option('[name=rating]','4')
            p.check('[name=consent]')
            p.click('#reviewForm button')
            p.get_by_text('접수됐습니다.',exact=False).wait_for()
            assert len(public())==6
            data=dict(author='test',rating=4,text='검증 문구',consent=True,state='published')
            assert post('reviews',data,site).status==409
            assert post('reviews',dict(data,website='spam'),site).status==400
            assert post('reviews',dict(data,rating=6),site).status==429
            assert post('reviews',data,site).status==429
            admin=ctx.new_page()
            admin.on('dialog',lambda d:d.accept())
            admin.goto(p.locator('#reviewAdmin').get_attribute('href'))
            admin.fill('#password',password)
            admin.click('#login button')
            admin.wait_for_selector('article')
            assert admin.locator('article').count()==1
            assert admin.evaluate("document.documentElement.scrollWidth<=innerWidth")
            def session(action,body):
                return admin.evaluate("""async ([action,body])=>{
                  const res=await fetch('/api/'+action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
                  return [res.status,await res.json()]
                }""",[action,body])
            assert session('list',{'state':'pending'})[0]==200
            original=session('list',{'state':'pending'})[1][0]
            def click(s):
                admin.get_by_role('button',name=s,exact=True).first.click()
            click('수정')
            admin.fill('article textarea','수정된 후기')
            click('수정 저장')
            admin.get_by_text('수정된 후기').wait_for()
            assert session('publish',original)[0]==409
            assert len(public())==6
            click('승인·공개')
            admin.get_by_text('승인·공개 완료').wait_for()
            assert len(public())==7
            p.reload()
            p.get_by_text('수정된 후기').wait_for()
            admin.set_viewport_size({'width':1280,'height':850})
            click('공개')
            admin.get_by_text('수정된 후기').wait_for()
            admin.locator('article').first.get_by_text('비공개').click()
            admin.get_by_text('비공개 완료').wait_for()
            assert len(public())==6
            click('비공개')
            click('삭제')
            admin.get_by_text('삭제 완료').wait_for()
            assert session('list',{'state':'hidden'})[1]==[]
            from board import run_board
            run_board(ctx,p,admin,session,post,click,site,worker)
            click('로그아웃')
            admin.get_by_text('로그아웃했습니다.').wait_for()
            assert post('list',{}).status==401
            assert session('list',{})[0]==401
            for _ in range(5):assert post('login',{'password':secrets.token_hex()}).status==401
            assert post('login',{'password':password}).status==429
            print('PASS: 4 locales, seed, queue, moderation, stale writes, session, spam and lockout')
    finally:
        web.terminate()
        if dev.poll() is None:os.killpg(dev.pid,signal.SIGTERM)
        dev.wait();web.wait()
