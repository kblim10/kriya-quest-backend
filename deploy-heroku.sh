# Heroku Deployment Quick Commands

# === STEP 1: Install Prerequisites ===
# Install Git: https://git-scm.com/download/win
# Install Heroku CLI: https://devcenter.heroku.com/articles/heroku-cli
# Restart PowerShell setelah install

# === STEP 2: Setup Git Repository ===
git init
git add .
git commit -m "Initial commit - Kriya Quest Backend"

# === STEP 3: Login Heroku ===
heroku login

# === STEP 4: Connect to Existing App ===
heroku git:remote -a kriya-quest-backend

# === STEP 5: Set Environment Variables ===
heroku config:set NODE_ENV=production
heroku config:set JWT_SECRET=kriyaquest_prod_secret_2025_super_secure_random_key
heroku config:set FRONTEND_URL=https://your-frontend-url.vercel.app
heroku config:set BACKEND_URL=https://kriya-quest-backend.herokuapp.com
heroku config:set GAME_URL=https://your-game-url.com

# WhatsApp (optional - isi jika sudah punya)
# heroku config:set WHATSAPP_API_URL=https://api.fonnte.com/send
# heroku config:set WHATSAPP_API_KEY=your_api_key
# heroku config:set WHATSAPP_SENDER_NUMBER=+6281234567890

# === STEP 6: Check Config (MongoDB harus sudah ada dari add-on) ===
heroku config

# === STEP 7: Deploy! ===
git push heroku main
# Or if your branch is 'master':
# git push heroku master

# === STEP 8: Check Logs ===
heroku logs --tail

# === STEP 9: Open App ===
heroku open

# ============================================
# COMMON COMMANDS (For Future Updates):
# ============================================

# Update code:
# git add .
# git commit -m "Update: your changes"
# git push heroku main

# Restart app:
# heroku restart

# View logs:
# heroku logs --tail

# Check dyno status:
# heroku ps

# Run bash in dyno:
# heroku run bash

# Update env variable:
# heroku config:set VARIABLE_NAME=value

# Scale dynos:
# heroku ps:scale web=1
