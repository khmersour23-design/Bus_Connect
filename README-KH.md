# Bus Connect — Deploy លើ AWS (ងាយ)

Project នេះមាន server តែមួយ៖ `backend` បម្រើទាំង API និង `frontend`។ មិនចាំបាច់ដំឡើង Nginx ឬ MongoDB Atlas ទេ។

1. **EC2**៖ Ubuntu 24.04, `t3.micro`។ Security Group បើក port **22** (My IP) និង **80** (Anywhere)។
2. **Upload** (ពីកុំព្យូទ័ររបស់អ្នក)៖
   ```bash
   scp -i key.pem bus-connect.zip ubuntu@IP_EC2:~
   ssh -i key.pem ubuntu@IP_EC2
   ```
3. **Deploy** (ក្នុង EC2)៖
   ```bash
   sudo apt-get install -y unzip
   unzip bus-connect.zip && cd bus-connect
   bash deploy.sh
   ```
   Script ដំឡើង Docker, បង្កើត `.env` ជាមួយ secret ចៃដន្យ, ចាប់ផ្ដើម website + MongoDB ហើយបង្ហាញ Admin password។ **សូមកត់ទុក Admin password**។
4. បើក `http://IP_EC2` ។

**Update ពេលក្រោយ**៖ upload zip ថ្មី, unzip, ហើយ `bash deploy.sh` ម្ដងទៀត (data មិនបាត់ទេ)។
**មើល log**៖ `sudo docker compose logs -f app`

**ប្រើ MongoDB Atlas ជំនួស**៖ បើក `.env` ដាក់បន្ទាត់ `MONGODB_URI=...` រួច `bash deploy.sh`។
**HTTPS/Domain**៖ ដាក់ domain ចង្អុល IP ហើយប្រើ Cloudflare ឬ Caddy ពីមុខ port 80 ពេលក្រោយ។
