from playwright.sync_api import sync_playwright
from pathlib import Path
import secrets
root='https://localhost/'
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 for w in (360,1280):
  p=b.new_page(viewport={'width':w,'height':820},has_touch=True)
  p.set_default_timeout(3500)
  errors=[]
  p.on('pageerror',lambda e:errors.append(e))
  p.on('dialog',lambda d:d.accept())
  f={k:Path(k).read_text() for k in ['index.html','en/index.html','ja/index.html','zh/index.html','404.html','data/site.json','data/reviews.json']}
  saved=[]
  def route(r):
   if not r.request.url.startswith(root):return r.abort()
   key=r.request.url[len(root):]
   if key=='admin/config.mjs':return r.fulfill(content_type='text/javascript',body='export const apiOrigin="https://localhost/api"')
   if key.startswith('api/'):
    if key=='api/save':saved.append(r.request.post_data_json)
    return r.fulfill(json={'login':{'token':secrets.token_hex()},'save':{'id':'c'*40},'load':{'head':'b'*40,'branch':'feature/audi-admin','f':f},'history':[{'id':'a'*40,'title':'기록'}],'logout':{}}[key[4:]])
   file=Path(key)
   if file.is_dir():file=file/'index.html'
   if not file.is_file():return r.abort()
   return r.fulfill(path=file)
  p.route('**/*',route)
  p.goto(root+'admin/')
  p.fill('#password',secrets.token_hex());p.click('form button')
  p.wait_for_selector('#panel article')
  assert p.locator('article').count()==6
  for i in [0,1,2,3,4]:
   p.locator('nav button').nth(i).click()
   p.wait_for_selector('article')
   assert p.evaluate('document.documentElement.scrollWidth')<=w
   if i==1:
    p.locator('input[type=file]').first.set_input_files('assets/images/entrance.webp')
    p.wait_for_selector(".photos img[src^=data]")
   if i==2:p.locator('article input').first.fill('010-0000-0000')
   if i==3:
    p.locator('article textarea').first.fill('새 소식')
    for lang in ['ko','en','ja','zh']:
     p.select_option('#language',lang)
     p.click('#preview')
     frame=p.frame_locator('iframe')
     frame.locator('#news').wait_for(state='attached')
     assert '00000000' in frame.locator('#callBtn').get_attribute('href')
     assert frame.locator('.hero-banner').evaluate('(img)=>img.naturalWidth')>0
     if lang=='ko':assert '새 소식' in frame.locator('#news').inner_text()
     p.click('#close')
  p.click('#save');p.get_by_text("GitHub 저장 완료").wait_for()
  assert saved[0]['uploads'] and saved[0]['data']['phone']=='010-0000-0000'
  p.click('#logout')
  p.wait_for_selector('#login')
  p.unroute_all(behavior='wait')
  p.close()
  assert not errors,errors
  print(w,'OK')
