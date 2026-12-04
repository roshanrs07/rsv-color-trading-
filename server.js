const express = require('express');
const session = require('express-session');
const bcrypt = require('bcryptjs');
const Database = require('better-sqlite3');
const path = require('path');

const app = express();
const db = new Database(process.env.DB_FILE || 'rs-color.sqlite');
const PORT = process.env.PORT || 3000;
const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || '').toLowerCase();
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || '';
const SESSION_SECRET = process.env.SESSION_SECRET || '';

if (!ADMIN_EMAIL || ADMIN_PASSWORD.length < 12 || SESSION_SECRET.length < 32) {
  console.error('Set ADMIN_EMAIL, ADMIN_PASSWORD (12+ chars), and SESSION_SECRET (32+ chars) before starting.');
  process.exit(1);
}
app.disable('x-powered-by');
app.use(express.json({limit:'20kb'}));
app.use(session({
  name:'rs.sid', secret:SESSION_SECRET, resave:false, saveUninitialized:false,
  cookie:{httpOnly:true,sameSite:'strict',secure:process.env.NODE_ENV==='production',maxAge:8*60*60*1000}
}));
db.exec(`
CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY, name TEXT NOT NULL, email TEXT UNIQUE NOT NULL, password_hash TEXT NOT NULL, points INTEGER NOT NULL DEFAULT 1000, created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS activity(id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL, type TEXT NOT NULL, details TEXT NOT NULL, points INTEGER NOT NULL, created_at TEXT NOT NULL, FOREIGN KEY(user_id) REFERENCES users(id));
`);
app.use(express.static(path.join(__dirname,'public')));
const now=()=>new Date().toISOString();
const safeUser=u=>({id:u.id,name:u.name,email:u.email,points:u.points});
function requireUser(req,res,next){if(!req.session.userId||req.session.role!=='user')return res.status(401).json({error:'Please log in'});next()}
function requireAdmin(req,res,next){if(req.session.role!=='admin')return res.status(401).json({error:'Admin login required'});next()}
function record(uid,type,details,points){db.prepare('INSERT INTO activity(user_id,type,details,points,created_at) VALUES(?,?,?,?,?)').run(uid,type,details,points,now())}
app.post('/api/signup',async(req,res)=>{try{
 const name=String(req.body.name||'').trim(),email=String(req.body.email||'').trim().toLowerCase(),password=String(req.body.password||'');
 if(name.length<2||name.length>60||!/^\\S+@\\S+\\.\\S+$/.test(email)||email.length>160||password.length<8||password.length>72)return res.status(400).json({error:'Enter a valid name, email and password (8–72 characters).'});
 const hash=await bcrypt.hash(password,12);db.prepare('INSERT INTO users(name,email,password_hash,created_at) VALUES(?,?,?,?)').run(name,email,hash,now());res.json({message:'Account created.'});
 }catch(e){res.status(400).json({error:e.code==='SQLITE_CONSTRAINT_UNIQUE'?'Email already registered':'Could not create account'});}});
app.post('/api/login',async(req,res)=>{const email=String(req.body.email||'').toLowerCase(),password=String(req.body.password||'');const u=db.prepare('SELECT * FROM users WHERE email=?').get(email);if(!u||!(await bcrypt.compare(password,u.password_hash)))return res.status(401).json({error:'Invalid email or password'});req.session.regenerate(err=>{if(err)return res.status(500).json({error:'Login failed'});req.session.userId=u.id;req.session.role='user';res.json({ok:true})})});
app.post('/api/admin-login',(req,res)=>{const email=String(req.body.email||'').toLowerCase(),password=String(req.body.password||'');if(email!==ADMIN_EMAIL||password!==ADMIN_PASSWORD)return res.status(401).json({error:'Invalid admin credentials'});req.session.regenerate(err=>{if(err)return res.status(500).json({error:'Login failed'});req.session.role='admin';res.json({ok:true})})});
app.post('/api/logout',(req,res)=>req.session.destroy(()=>res.json({ok:true})));
app.get('/api/me',(req,res)=>{if(req.session.role==='admin')return res.json({role:'admin'});if(req.session.role!=='user')return res.status(401).json({error:'Not logged in'});const u=db.prepare('SELECT * FROM users WHERE id=?').get(req.session.userId);if(!u)return res.status(401).json({error:'Account not found'});res.json({role:'user',...safeUser(u)})});
app.post('/api/demo-points',requireUser,(req,res)=>{const u=db.prepare('SELECT * FROM users WHERE id=?').get(req.session.userId);db.prepare('UPDATE users SET points=points+500 WHERE id=?').run(u.id);record(u.id,'Demo credit','Added 500 practice points',500);res.json({ok:true})});
app.post('/api/play',requireUser,(req,res)=>{const color=String(req.body.color||''),stake=Number(req.body.stake);if(!['Red','Green','Violet'].includes(color)||!Number.isInteger(stake)||stake<10||stake>500)return res.status(400).json({error:'Choose a color and enter 10–500 demo points'});const u=db.prepare('SELECT * FROM users WHERE id=?').get(req.session.userId);if(stake>u.points)return res.status(400).json({error:'Not enough demo points'});const result=['Red','Green','Violet'][Math.floor(Math.random()*3)],delta=color===result?stake*2:-stake;db.prepare('UPDATE users SET points=points+? WHERE id=?').run(delta,u.id);record(u.id,'Practice round',`Picked ${color}; result ${result}`,delta);res.json({result,delta})});
app.get('/api/history',requireUser,(req,res)=>{const items=db.prepare('SELECT type,details,points,created_at FROM activity WHERE user_id=? ORDER BY id DESC LIMIT 50').all(req.session.userId).map(x=>({...x,time:x.created_at.slice(0,19).replace('T',' ')}));res.json({items})});
app.get('/api/admin/users',requireAdmin,(req,res)=>{const users=db.prepare('SELECT id,name,email,points,created_at FROM users ORDER BY id DESC LIMIT 200').all().map(u=>({...u,joined:u.created_at.slice(0,10)}));res.json({users})});
app.listen(PORT,()=>console.log(`RS Color Trading demo running at http://localhost:${PORT}`));
