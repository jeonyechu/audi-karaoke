"""Exercise the Pages artifact under the repository prefix, without network access."""
import shutil, subprocess, tempfile
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
base = 'https://localhost/audi-karaoke/'
with tempfile.TemporaryDirectory() as tmp, sync_playwright() as pw:
    out = Path(tmp)/'site'
    subprocess.run(['bash','scripts/build-pages.sh',out],cwd=root,check=True)
    assert set(f.name for f in out.iterdir()) == set('index.html venue.html media men women group all 404.html inquiry-board.html inquiry.html assets data en ja zh robots.txt sitemap.xml'.split())
    for f in (root/'assets/images').iterdir():
        if f.is_file():
            assert f.read_bytes()==(out/f.relative_to(root)).read_bytes()
    missing=[]
    def local(route):
        url=route.request.url
        if url.startswith(base):
            path=out/urlsplit(url[len(base):]).path
            if path.is_dir(): path=path/'index.html'
            if path.is_file(): return route.fulfill(path=path)
            missing.append(path.name)
        if '/api/inquiries/list' in url: return route.fulfill(json={'rows':[],'more':False},headers={'Access-Control-Allow-Origin':'*'})
        route.abort()
    browser=pw.chromium.launch(executable_path=shutil.which('chromium'),args=['--no-sandbox'])
    p=browser.new_page()
    p.route('**/*',local)
    p.set_default_timeout(3500)
    def fits():
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),(lang,width,p.url)
    for width in [320,390,430,1280,1440]:
        lang='ko'
        p.set_viewport_size(dict(width=width,height=850))
        p.goto(base)
        fits()
        links=p.locator('main > a')
        assert links.count()==3
        positions=links.evaluate_all('els=>els.map(a=>a.getBoundingClientRect().top)')
        assert len(set(positions))==(3 if width<851 else 1)
        assert p.locator('meta[property="og:image"]').get_attribute('content').endswith('/media/share-guide.jpg')
        for i, page in enumerate(['men','women','group']):
            links.nth(i).click()
            p.wait_for_url(base+page+'/')
            fits()
            assert p.locator('a[href="#reviews"]').count()==1
            assert p.locator('#rooms .tile').count()==10
            assert p.locator('#reviewForm').count()==1
            assert p.locator('.hero-hallway').get_attribute('src').endswith(['audi-hallway-ai.webp','hall-men.webp','hall-empty.webp'][i])
            if i<2:
                assert p.locator('.look').count()==8
                p.locator('.look').last.click()
                p.click('#reroll')
                p.click('#ask')
            else:
                assert p.locator('.room').count()==3
                p.locator('.room').last.click()
                p.locator('dialog .gold').click()
            assert p.locator('dialog #sms').get_attribute('href').startswith('sms:')
            p.keyboard.press('Escape')
            p.locator('footer .share').click()
            assert p.locator('#guest-dialog img').get_attribute('src').endswith('share-'+page+'.jpg')
            p.keyboard.press('Escape')
            p.locator('header .brand').click()
            p.wait_for_url(base)
    for lang in ['ko','en','ja','zh']:
        prefix='' if lang=='ko' else lang+'/'
        home=base+(prefix+'home/' if prefix else '')
        for width in [390,1280]:
            p.set_viewport_size(dict(width=width,height=850))
            p.goto(home)
            fits()
            assert p.locator('header h1').is_visible()
            assert p.locator('.languages a').count()==4
            assert p.locator('.languages a[aria-current]').evaluate('a=>a.href')==home
            for i, category in enumerate(['men','women','group']):
                assert p.locator('main>a').nth(i).evaluate('a=>a.href')==base+prefix+category+'/'
            p.locator('main>a').nth(1).click()
            p.wait_for_url(base+prefix+'women/')
            fits()
            assert p.locator('.look').count()==8
            assert p.locator('#lang').input_value()==lang
            assert p.locator('.faq-contact a').evaluate('a=>a.href')==base+'inquiry-board.html?lang='+lang
            dest='en' if lang=='ko' else 'ko'
            p.select_option('#lang',dest)
            p.wait_for_url(base+('en/' if dest=='en' else '')+'women/')
            assert p.locator('.look').count()==8
            p.goto(base+'inquiry-board.html?lang='+lang)
            assert p.locator('#back').evaluate('a=>a.href')==home
            assert p.locator('#board-lang').input_value()==lang
    p.goto(base+'#reviews')
    p.wait_for_url(base+'venue.html#reviews')
    for lang in ['ko','en','ja','zh']:
        for width in [320,390,430,1280,1440]:
            p.set_viewport_size(dict(width=width,height=850))
            p.goto(base+('venue.html' if lang=='ko' else lang+'/'))
            fits()
            if width == 320:
                assert p.locator('#reviewForm').evaluate('''form => {
                    const bounds = form.getBoundingClientRect();
                    return [...form.querySelectorAll('input:not(.guest-trap),select,textarea')]
                        .every(el => { const r = el.getBoundingClientRect();
                            return r.left >= bounds.left - 1 && r.right <= bounds.right + 1; });
                }'''), (lang, width, 'review form bounds')
            assert p.locator('#faq details').count()==9
            assert p.evaluate("""[...document.querySelectorAll('script[type="application/ld+json"]')].some(s=>JSON.parse(s.textContent).mainEntity?.length===9)""")
            assert p.locator('.faq-contact a').evaluate('a=>a.href')==base+'inquiry-board.html?lang='+lang
            if width<500:
                heights=p.locator('.dock a').evaluate_all('links=>links.map(a=>a.offsetHeight)')
                assert len(heights)>=2 and min(heights)>0 and len(set(heights))==1,(lang,width,heights)
            p.goto(base+'inquiry-board.html?lang='+lang)
            fits()
            assert p.locator('html').get_attribute('lang')==('zh-Hans' if lang=='zh' else lang)
            p.click('#write')
            fits()
            print('PASS',lang,width)
    assert not missing, set(missing)
    browser.close()
