# Firebase security and deployment

This application uses Firebase's browser configuration. Its API key identifies the project; it is not the coach's password or an administrative credential. Never put service-account keys, passwords or private tokens in the repository.

Before resolving the Google API key alert, the project owner must inspect the Browser key in Google Cloud Console, APIs & Services, Credentials. Confirm its API allowlist contains only required Firebase APIs, restrict website use where compatible with Firebase Authentication, and test login and Firestore after changes. Do not allow unrelated billable APIs (especially Gemini or Maps). If the old key was unrestricted or misused, create a restricted replacement, update the web configuration and build, verify the live application, then revoke the old key. Removing a key from Git history is not a substitute for restrictions or revocation.

Deploy the existing coach-only Firestore and Storage rules to the production project. Verify that unauthorized identities cannot read or write records. Emulator tests do not establish the production configuration. Review API usage, authentication quotas and billing alerts. Consider App Check after monitoring legitimate traffic.

GitHub Pages: select GitHub Actions as the publishing source in repository Settings > Pages. The Publish coach workspace workflow runs tests, validates images and builds the site before deployment. Branch-based publishing can bypass that gate. Avoid enabling both publishing methods.

Official reference: https://firebase.google.com/docs/projects/api-keys
