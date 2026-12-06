# Bus Connect

One project, one server: `backend/` (Node.js + Express + MongoDB) also serves `frontend/`.

## Deploy on AWS EC2 (Ubuntu 24.04)
1. Launch EC2, open Security Group ports **22** (SSH) and **80** (HTTP).
2. Upload and run:
   ```bash
   scp -i key.pem bus-connect.zip ubuntu@EC2_IP:~
   ssh -i key.pem ubuntu@EC2_IP
   sudo apt-get install -y unzip && unzip bus-connect.zip && cd bus-connect
   bash deploy.sh
   ```
3. Open `http://EC2_IP`. The admin password is printed once and kept in `.env`.

Update later: upload the new zip, unzip over the old folder, run `bash deploy.sh` again.
Logs: `sudo docker compose logs -f app`. Stop: `sudo docker compose down`.

## Run on your computer
With Docker: `cp .env.example .env && docker compose up --build` → http://localhost:80
Without Docker: `cd backend && cp .env.example .env && npm install && npm start` (needs a MongoDB URI) → http://localhost:5000
