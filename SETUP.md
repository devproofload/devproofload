# Budget Tracker - Setup Guide

## 1. Create a Supabase Project

1. Go to [supabase.com](https://supabase.com) and sign up / sign in
2. Click **New Project**
3. Choose a name, set a database password, and pick a region close to you
4. Wait for the project to finish provisioning

## 2. Set Up the Database

1. In your Supabase dashboard, go to **SQL Editor**
2. Click **New Query**
3. Copy the entire contents of `sql/schema.sql` and paste it into the editor
4. Click **Run** to create all tables, policies, and triggers

## 3. Configure Authentication

1. Go to **Authentication > Providers** in your Supabase dashboard
2. Make sure **Email** provider is enabled
3. Under **Email Templates**, you can customize the password reset email if desired
4. Under **URL Configuration**, set the **Site URL** to where you'll host the app (e.g., `http://localhost:8000` for local development)

## 4. Connect the App to Supabase

1. In your Supabase dashboard, go to **Settings > API**
2. Copy your **Project URL** and **anon/public** key
3. Open `js/supabase-config.js` and replace the placeholder values:

```javascript
const SUPABASE_URL = 'https://your-project-id.supabase.co';
const SUPABASE_ANON_KEY = 'your-anon-key-here';
```

## 5. Run the App Locally

You can serve the files with any static file server. The simplest way:

```bash
# Using Python (built-in)
python3 -m http.server 8000

# Then open http://localhost:8000 in your browser
```

Other options:
```bash
# Using Node.js (npx, no install needed)
npx serve .

# Using PHP
php -S localhost:8000
```

## 6. Create Your First Admin Account

1. Open the app in your browser
2. Click **Create account**
3. Enter your name, email, and password
4. Check your email and confirm the account
5. Sign in

To make yourself an admin, go to your Supabase dashboard:
1. Go to **Table Editor > profiles**
2. Find your profile row
3. Change the `role` column from `standard` to `admin`
4. Now you'll see the **Users** tab when you sign in

## 7. Deploy (Optional)

To make the app available online, you can deploy the static files to:

- **Netlify**: Drag and drop the project folder at [netlify.com/drop](https://app.netlify.com/drop)
- **Vercel**: Connect your GitHub repo at [vercel.com](https://vercel.com)
- **GitHub Pages**: Push to a repo and enable Pages in settings

Since all backend logic runs on Supabase, you only need static file hosting.

## Project Structure

```
budgeting-app/
├── index.html              # Main HTML (auth pages + app shell)
├── css/
│   └── style.css           # Dark mode theme styles
├── js/
│   ├── supabase-config.js  # Supabase connection settings
│   ├── auth.js             # Login, signup, password reset
│   ├── bills.js            # Bills CRUD + recurring logic
│   ├── income.js           # Income CRUD + recurring logic
│   ├── optionals.js        # Optionals CRUD
│   ├── dashboard.js        # Monthly overview + surplus/deficit
│   ├── users.js            # Admin user management
│   ├── modal.js            # Notes + attachment modal
│   └── app.js              # Main app controller + tab navigation
└── sql/
    └── schema.sql          # Database schema (run in Supabase SQL Editor)
```
