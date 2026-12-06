require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const bcrypt = require('bcryptjs');
const path = require('path');
const User = require('./models/User');
const authRoutes = require('./routes/authRoutes');
const tripRoutes = require('./routes/tripRoutes');
const bookingRoutes = require('./routes/bookingRoutes');

const app = express();
const PORT = process.env.PORT || 5000;
const HOST = process.env.HOST || '127.0.0.1'; // Docker sets 0.0.0.0
// Security headers. CSP allows our own files + Google Fonts; HTTPS-only rules are off so plain http://IP works.
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
  hsts: false,
  contentSecurityPolicy: { directives: {
    defaultSrc: ["'self'"],
    scriptSrc: ["'self'"],
    styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
    fontSrc: ["'self'", 'https://fonts.gstatic.com'],
    imgSrc: ["'self'", 'data:'],
    connectSrc: ["'self'"],
    upgradeInsecureRequests: null
  } }
}));
app.use(cors({ origin: process.env.FRONTEND_ORIGIN ? process.env.FRONTEND_ORIGIN.split(',').map(x=>x.trim()) : true }));
app.use(express.json({limit:'1mb'}));
app.use('/api/auth',rateLimit({windowMs:15*60*1000,limit:50,standardHeaders:true,legacyHeaders:false}));
app.get('/api/health',(req,res)=>res.json({status:'ok',service:'BusConnect API'}));
app.use('/api/auth',authRoutes);
app.use('/api',tripRoutes.router);
app.use('/api/bookings',bookingRoutes);
// Frontend: the same server serves ../frontend, so one process = whole website
app.use(express.static(path.join(__dirname,'..','frontend')));
app.use((req,res)=>res.status(404).json({error:'NOT_FOUND'}));
app.use((err,req,res,next)=>{console.error(err);res.status(err.status||500).json({error:err.code||'SERVER_ERROR'});});

async function start(){
 if(!process.env.MONGODB_URI||!process.env.JWT_SECRET)throw new Error('MONGODB_URI and JWT_SECRET must be configured in .env');
 await mongoose.connect(process.env.MONGODB_URI);
 console.log('MongoDB connected');
 if(process.env.ADMIN_EMAIL&&process.env.ADMIN_PASSWORD){
  const email=process.env.ADMIN_EMAIL.toLowerCase();
  const exists=await User.findOne({email});
  if(!exists)await User.create({name:process.env.ADMIN_NAME||'Admin',email,passwordHash:await bcrypt.hash(process.env.ADMIN_PASSWORD,12),role:'admin'});
 }
 app.listen(PORT,HOST,()=>console.log(`Bus Connect running on http://${HOST}:${PORT}`));
}
start().catch(err=>{console.error('Startup failed:',err.message);process.exit(1);});
