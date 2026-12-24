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
        if mode=='legacy-review':
            sql("""CREATE TABLE guest_reviews (
                id TEXT PRIMARY KEY, author TEXT NOT NULL, rating INTEGER NOT NULL,
                body TEXT NOT NULL, state TEXT NOT NULL, created INTEGER NOT NULL
            );
            INSERT INTO guest_reviews VALUES ('sample','sample',4,'review','published',5);
            CREATE TABLE inquiries (
                id TEXT PRIMARY KEY, body TEXT NOT NULL, phone TEXT,
                wants_call INTEGER NOT NULL DEFAULT 0, wants_sms INTEGER NOT NULL DEFAULT 0,
                wants_board INTEGER NOT NULL DEFAULT 0, password_hash TEXT, reply TEXT,
                state TEXT NOT NULL DEFAULT 'new', created INTEGER NOT NULL, updated INTEGER NOT NULL
            );
            INSERT INTO inquiries(id,body,created,updated) VALUES ('legacy','legacy',1,1);""")
        elif mode!='fresh':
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
        review_names={r['name'] for r in sql("PRAGMA table_info(guest_reviews)")}
        assert {'version','fingerprint'}<=review_names
        if mode!='fresh':
            assert sql('SELECT version,nickname FROM inquiries WHERE body=\'legacy\'')==[dict(version=1,nickname='preserve' if mode=='partial' else None)]
            assert sql("SELECT count(*) AS n FROM guest_reviews WHERE body='review'")[0]['n']==1
            if mode!='legacy-review':
                assert sql("SELECT count(*) AS n FROM sessions WHERE id='existing'")[0]['n']==1
        indexes={r['name'] for r in sql("SELECT name FROM sqlite_master WHERE type='index'")}
        assert {'guest_status','guest_duplicate'}<=indexes
        print('PASS migration',mode,flush=True)
for mode in ['fresh','old','partial','legacy-review']:check(mode)
