# MongoDB Setup Guide for VIMS

## Current Issue
Your MongoDB Atlas cluster cannot be reached from your current IP address.

## Solution Options

### Option 1: Local MongoDB (Recommended for Development)

#### Windows Installation:
1. Download MongoDB Community Server from: https://www.mongodb.com/try/download/community
2. Run the installer (choose "Complete" installation)
3. Select "Install MongoDB as a Service" (recommended)
4. Install MongoDB Compass (GUI tool) if desired
5. Complete installation

#### Verify Installation:
```cmd
mongod --version
mongo --version
```

#### Start MongoDB (if not running):
```cmd
net start MongoDB
```

#### Your .env is already configured for local MongoDB:
```
MONGO_URI=mongodb://localhost:27017/vims
```

---

### Option 2: Fix MongoDB Atlas Connection

#### Step 1: Check if cluster is active
1. Login to https://cloud.mongodb.com/
2. Check if your cluster (cluster0.n6jlbgg) is running
3. If paused, click "Resume" to restart it

#### Step 2: Whitelist Your IP
1. Go to: **Security > Network Access**
2. Click: **"+ ADD IP ADDRESS"**
3. Choose one:
   - **Add Current IP Address** (specific to your location)
   - **Allow Access from Anywhere** (0.0.0.0/0) - for development only

#### Step 3: Update .env with correct Atlas URI
Uncomment and use the mongodb+srv format:

```env
# Use this one for Atlas
MONGO_URI=mongodb+srv://yordanosenawgaw_db_user:Yordi%402462@cluster0.n6jlbgg.mongodb.net/vims?retryWrites=true&w=majority

# Comment out local
# MONGO_URI=mongodb://localhost:27017/vims
```

---

### Option 3: Create New MongoDB Atlas Cluster

If your cluster is deleted or unavailable:

1. Go to https://cloud.mongodb.com/
2. Click **"Build a Database"**
3. Choose **Free Tier (M0)**
4. Select a cloud provider and region (closest to you)
5. Name your cluster (e.g., "vims-cluster")
6. Click **"Create Cluster"**

#### Configure the new cluster:
1. Create a database user:
   - Go to: **Security > Database Access**
   - Click: **"+ ADD NEW DATABASE USER"**
   - Username: `vims_user`
   - Password: (generate a secure password)
   - Role: **Atlas Admin** or **Read and write to any database**
   - Click **"Add User"**

2. Whitelist IP:
   - Go to: **Security > Network Access**
   - Add IP: `0.0.0.0/0` (for development)

3. Get connection string:
   - Go to: **Database > Connect**
   - Choose: **"Connect your application"**
   - Copy the connection string
   - Replace `<password>` with your actual password
   - Update MONGO_URI in .env

---

## Testing Connection

After setup, test your connection:

```bash
cd backend
node -e "require('dotenv').config(); const mongoose = require('mongoose'); mongoose.connect(process.env.MONGO_URI).then(() => console.log('✅ Connected!')).catch(err => console.error('❌ Error:', err.message));"
```

Or start your backend server:
```bash
cd backend
npm start
```

Look for: `MongoDB Connected: [host]`

---

## Current .env Configuration

Your `.env` is currently set to LOCAL MongoDB:
```
MONGO_URI=mongodb://localhost:27017/vims
```

To switch back to Atlas, uncomment the Atlas URI and comment out the local one.

---

## Troubleshooting

### "MongoNetworkError: failed to connect to server"
- Local MongoDB: Make sure MongoDB service is running (`net start MongoDB`)
- Atlas: Check IP whitelist and cluster status

### "Authentication failed"
- Check username and password in connection string
- Verify user has correct permissions in Atlas

### "Server selection timeout"
- Atlas cluster might be paused (resume it)
- Network/firewall blocking MongoDB ports (27017)
- IP not whitelisted

---

## Recommended: Local MongoDB for Development

For development work, local MongoDB is faster and doesn't require internet:
- No network latency
- Works offline
- No IP whitelist management
- Free and unlimited

Use MongoDB Atlas for:
- Production deployments
- Team collaboration
- Automatic backups
- Managed scaling
