import 'dotenv/config';
import express from 'express';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import path from 'node:path';
const app=express();
app.use(express.json({limit:'32kb'}));
const secret=process.env.JWT_SECRET;
if(!secret || secret.length<32) throw new Error('Set JWT_SECRET (32+ characters)');
const User=mongoose.model('User',new mongoose.Schema({email:{type:String,unique:true,required:true},password:String}));
const Task=mongoose.model('Task',new mongoose.Schema({owner:{type:mongoose.Schema.Types.ObjectId,required:true,index:true},title:{type:String,required:true,maxlength:120},description:{type:String,maxlength:1000},status:{type:String,enum:['Todo','In progress','Done'],default:'Todo'},due:String,priority:{type:String,enum:['High','Medium','Low'],default:'Medium'}},{timestamps:true}));
const wrap=fn=>(req,res,next)=>Promise.resolve(fn(req,res,next)).catch(next);
app.post('/api/auth/:mode',wrap(async(req,res)=>{
 const {email,password}=req.body;
 if(typeof email!=='string'||!/^\S+@\S+\.\S+$/.test(email)||typeof password!=='string'||password.length<8||password.length>72)return res.status(400).json({error:'Valid email and password (8–72 characters) required'});
 const key=email.trim().toLowerCase();let user=await User.findOne({email:key});
 if(req.params.mode==='register'){if(user)return res.status(409).json({error:'Account exists'});user=await User.create({email:key,password:await bcrypt.hash(password,12)});}
 else if(req.params.mode!=='login'||!user||!await bcrypt.compare(password,user.password))return res.status(401).json({error:'Invalid credentials'});
 res.json({token:jwt.sign({sub:String(user._id)},secret,{expiresIn:'2h'})});
}));
app.use('/api',(req,res,next)=>{try{req.owner=jwt.verify(req.headers.authorization?.split(' ')[1],secret,{algorithms:['HS256']}).sub;next();}catch{res.status(401).json({error:'Sign in required'});}});
app.get('/api/tasks',wrap(async(req,res)=>res.json(await Task.find({owner:req.owner}).sort('-createdAt'))));
const fields=b=>Object.fromEntries(['title','description','status','due','priority'].filter(k=>typeof b[k]==='string').map(k=>[k,b[k]]));
app.post('/api/tasks',wrap(async(req,res)=>res.status(201).json(await Task.create({...fields(req.body),owner:req.owner}))));
app.patch('/api/tasks/:id',wrap(async(req,res)=>{const t=await Task.findOneAndUpdate({_id:req.params.id,owner:req.owner},{$set:fields(req.body)},{new:true,runValidators:true});res.status(t?200:404).json(t||{error:'Not found'});}));
app.delete('/api/tasks/:id',wrap(async(req,res)=>{const t=await Task.findOneAndDelete({_id:req.params.id,owner:req.owner});res.status(t?200:404).json(t?{ok:true}:{error:'Not found'});}));
app.use('/api',(req,res)=>res.status(404).json({error:'Not found'}));
app.use(express.static('dist'));app.get('*',(req,res)=>res.sendFile(path.resolve('dist/index.html')));
app.use((err,req,res,next)=>res.status(err.name==='ValidationError'||err.name==='CastError'?400:err.code===11000?409:500).json({error:'Request could not be completed'}));
await mongoose.connect(process.env.MONGODB_URI, process.env.MONGODB_DB_NAME ? {dbName:process.env.MONGODB_DB_NAME} : {});
const listener=app.listen(Number(process.env.PORT ?? 3000),()=>console.log('TaskFlow ready on port '+listener.address().port));

