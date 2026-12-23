"""Exercise the same D1 migration twice on fresh, old and partial local schemas."""
import json,os,subprocess,tempfile
from pathlib import Path
worker=Path(__file__).resolve().parents[1]/'worker'
cli=os.environ.get('WRANGLER','wrangler')
def check(mode):
    with tempfile.TemporaryDirectory() as tmp:
        def sql(cmd):
            out=subprocess.check_output([cli,'d1','execute','audi-admin','--local','--persist-to',tmp,'--json','--command',cmd],cwd=worker)
            return json.loads(out)[-1]['results']
        def migrate():
            subprocess.run(['node','migrate.mjs','--local',tmp],cwd=worker,env=dict(os.environ,WRANGLER=cli),check=True)
        if mode!='fresh':
            sql((worker/'schema.sql').read_text()+(worker/'inquiries.sql').read_text())
            sql("""INSERT INTO sessions VALUES ('existing',9999999999999);
            INSERT INTO guest_reviews (id,author,rating,body,created) VALUES ('sample','sample',4,'review',5);
            INSERT INTO inquiries(id,body,created,updated) VALUES ('legacy','legacy',1,1);""")
            if mode=='partial':
                sql("ALTER TABLE inquiries ADD COLUMN nickname TEXT; UPDATE inquiries SET nickname='preserve';")
        migrate()
        migrate()
        names={r['name'] for r in sql("PRAGMA table_info(inquiries)")}
        assert {'nickname','version','request_key','request_digest','fingerprint','completed_at','retention_hold'}<=names
        if mode!='fresh':
            assert sql('SELECT version,nickname FROM inquiries WHERE body=\'legacy\'')==[dict(version=1,nickname='preserve' if mode=='partial' else None)]
            assert sql("SELECT count(*) AS n FROM sessions WHERE id='existing'")[0]['n']==1
            assert sql("SELECT count(*) AS n FROM guest_reviews WHERE body='review'")[0]['n']==1
        print('PASS migration',mode,flush=True)
for mode in ['fresh','old','partial']:check(mode)
