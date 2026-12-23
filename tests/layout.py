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
    assert set(f.name for f in out.iterdir()) == set('index.html 404.html inquiry-board.html inquiry.html assets data en ja zh robots.txt sitemap.xml'.split())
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
    for lang in ['ko','en','ja','zh']:
        for width in [320,390,430,1280,1440]:
            p.set_viewport_size(dict(width=width,height=850))
            p.goto(base+('' if lang=='ko' else lang+'/'))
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
