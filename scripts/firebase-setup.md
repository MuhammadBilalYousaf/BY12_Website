# Firebase Setup Instructions

## 1. Create a Firebase Project
- Go to [Firebase Console](https://console.firebase.google.com/)
- Click "Create a new project"
- Name it "perfume-luxe"
- Enable Google Analytics (optional)

## 2. Set Up Authentication
- In Firebase Console, go to Authentication
- Click "Get started"
- Enable Email/Password provider
- (Optional) Enable Google Sign-in

## 3. Create Firestore Database
- Go to Firestore Database
- Click "Create database"
- Choose "Start in production mode"
- Select your preferred region (closest to your users)

## 4. Create Storage Bucket
- Go to Storage
- Click "Get started"
- Use default settings
- Click "Done"

## 5. Set Up Security Rules
The rules live in this repository. Deploy the website first, then publish them:

1. Firestore Database > Rules: paste the whole of `firestore.rules`, press Publish.
2. Storage > Rules: paste the whole of `storage.rules`, press Publish.

Never use rules that only check `request.auth != null`. Anyone can create an account, so that
would let any visitor change prices and read orders.

## 6. Get Your Firebase Config
- In Firebase Console, go to Project Settings (gear icon)
- Scroll to "Your apps" section
- Click on the web app (or create one)
- Copy the config object

## 7. Add Environment Variables to Vercel
In your Vercel project settings, add these environment variables:

\`\`\`
NEXT_PUBLIC_FIREBASE_API_KEY=your_api_key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your_auth_domain
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your_storage_bucket
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_messaging_sender_id
NEXT_PUBLIC_FIREBASE_APP_ID=your_app_id

# Server only. Never add NEXT_PUBLIC_ to these.
FIREBASE_CLIENT_EMAIL=service_account_email
FIREBASE_PRIVATE_KEY=service_account_private_key
UPLOADTHING_TOKEN=token_from_the_by12_app_on_uploadthing
EMAIL_USER=gmail_address_that_sends_order_emails
EMAIL_PASS=gmail_app_password
GEMINI_API_KEY=optional_writes_blog_and_product_drafts
\`\`\`

## 8. Initialize Collections
- Go to Firestore Database
- Create a collection named "products"
- Create a collection named "users"
- Create a collection named "orders"
- Create a collection named "carts"
- Create a collection named "reviews"
- Create a collection named "deals"

Collections will be auto-created when you write documents, but creating them first helps organize your database.
