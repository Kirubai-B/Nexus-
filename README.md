# Nexus Intel Platform

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![Status](https://img.shields.io/badge/status-production--ready-green.svg)
![Version](https://img.shields.io/badge/version-1.0.0-purple.svg)

A full-stack competitive intelligence platform with real-time insights, NWC payments, and team collaboration.

## 🚀 Features

- **Real-Time Intelligence**: Live tech news feed via Hacker News API.
- **Crypto Payments**: Native Bitcoin/Lightning support via Nostr Wallet Connect (NWC).
- **Competitor Tracking**: Monitor pricing, hiring, and product updates.
- **Team Management**: Invite up to 3 team members.
- **Knowledge Library**: External link repository.
- **Interactive Battlecards**: Compare pricing and features.

## 🛠️ Deployment Instructions (Vercel)

This project is a static web application and is ready for immediate deployment on Vercel.

### Option 1: Vercel CLI (Recommended)

1.  Install Vercel CLI:
    ```bash
    npm i -g vercel
    ```
2.  Run the deploy command from this directory:
    ```bash
    vercel
    ```
3.  Follow the prompts.

### Option 2: Git Integration

1.  Push this code to a GitHub/GitLab/Bitbucket repository.
2.  Import the project in your Vercel Dashboard.
3.  Vercel will detect the static files.
4.  Click **Deploy**.

## 💻 Local Development

To run locally:
1.  Open `index.html` in your browser.
2.  Or use a simple HTTP server:
    ```bash
    npx serve .
    ```

## 📂 File Structure

- `index.html`: Landing page
- `app.html`: Main application dashboard
- `login.html`: Authentication
- `app.js`: Core logic (News API, NWC, Data)
- `styles.css` / `extra_styles.css`: Styling

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.
