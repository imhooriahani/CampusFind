# CampusFind — Campus Lost & Found

CampusFind is a text-only lost-and-found web application for university students. Students can report lost belongings, share found items, search/filter campus posts and manage their own reports.

## Features
- Firebase Authentication: email/password sign up, sign in and sign out.
- Cloud Firestore live posts using `onSnapshot()`.
- Create, read, update and delete posts (CRUD).
- Lost / Found post types and item categories.
- Search by item title, description, location or category.
- Filter by type, Open / Resolved status, and My Posts.
- Dashboard counters for total, lost, found and resolved posts.
- Mark a post as resolved or reopen it.
- Edit posts through an edit dialog; only the post owner sees management actions.
- Text-only design: no image or file uploads.
- Firestore Security Rules validate data and restrict modifications to the owner.

## Tech stack
HTML, CSS, JavaScript ES modules, Firebase Authentication, Cloud Firestore and Firebase Security Rules.

## Firestore data model
Collection: `items`

Each document contains:
- `type`: `lost` or `found`
- `category`: Documents, Electronics, Accessories, Books & Notes, Clothing, Keys & Cards, or Other
- `title`, `description`, `location`, `contact`, `itemDate`
- `status`: `open` or `resolved`
- `ownerUid`, `ownerName`
- `createdAt`, `updatedAt`: Firestore timestamps

## Setup
1. Create a Firebase project using the Spark (free) plan.
2. In Firebase Authentication, enable the Email/Password provider.
3. Create a Cloud Firestore database.
4. Register a Web App in Firebase Project Settings and copy its config into `firebase-config.js`.
5. Publish the contents of `firestore.rules` in Firestore Database → Rules.
6. Add your local development domain and deployed Vercel domain to Authentication → Settings → Authorized domains.
7. Run with VS Code Live Server or another local static web server. ES modules should not be opened directly with `file://`.

## Deploy on Vercel
Push the project folder to a public GitHub repository, import that repository into Vercel and deploy. Add the deployed domain to Firebase Authentication's authorized domains.

## CRUD mapping
| CRUD | Implementation |
|---|---|
| Create | `addDoc()` when publishing a post |
| Read | `onSnapshot()` to receive live posts |
| Update | `updateDoc()` for editing and status changes |
| Delete | `deleteDoc()` for deleting an owned post |

## Important

This application uses the Firebase web configuration for the CampusFind project. Keep Firestore Security Rules published and correctly configured. Never commit Firebase Admin SDK service-account keys or other server-side secrets to the public repository.
