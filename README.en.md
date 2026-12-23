> 🇪🇸 [Leer en español](README.md)

# OpenJornada Webapp

Web application for workers in the OpenJornada system, built with React, TypeScript, and Vite.

## 🎯 Features

- **React 18**: Modern UI library
- **TypeScript**: Full type-safety
- **Vite**: Ultra-fast build tool with HMR
- **Tailwind CSS**: Utility-first CSS framework
- **Axios**: HTTP client with interceptors
- **React Router**: View navigation
- **React Hot Toast**: Elegant notifications
- **Auto-authentication**: Automatic JWT token management
- **Timezone Detection**: Automatic browser detection

## 🚀 Quick Start

### Installation

```bash
# Install dependencies
npm install

# Development mode
npm run dev

# Production build
npm run build

# Preview build
npm run preview

# Linting
npm run lint
```

### URLs

- **Development**: http://localhost:5173
- **Production**: Configure according to your deployment

### Kiosk tablet setup

Activate the device in the admin panel, then open this app's `/kiosk` route on
the tablet (for example, `/trabajadores/kiosk` when that base path is configured).
Use the tenant's usual HTTPS URL; worker sessions close automatically after
inactivity. Install the PWA from the browser and, if needed, use Guided Access
(iPad) or screen pinning (Android) to keep the tablet on this screen.

## 📦 Project Structure

```
openjornada-webapp/
├── src/
│   ├── components/         # React components
│   │   ├── Login.tsx      # Worker authentication
│   │   ├── Dashboard.tsx  # Main menu
│   │   ├── CreateTimeRecord.tsx  # Clock in/out
│   │   ├── CreateIncident.tsx    # Report incidents
│   │   ├── Settings.tsx          # Change password
│   │   ├── ForgotPassword.tsx    # Password recovery
│   │   └── ResetPassword.tsx     # Reset password
│   ├── services/
│   │   └── api.ts         # API client with Axios
│   ├── types/
│   │   └── index.ts       # TypeScript definitions
│   ├── App.tsx            # Root component with Router
│   ├── main.tsx           # Entry point
│   └── index.css          # Global styles
├── public/                # Static files
├── .env.example          # Example environment variables
├── vite.config.ts        # Vite configuration
├── tailwind.config.js    # Tailwind configuration
└── package.json          # Dependencies
```

## 🔧 Configuration

### Environment Variables

Create a `.env` file based on `.env.example`:

```env
# API Backend URL
VITE_API_URL=http://localhost:8000

# API credentials for JWT authentication
VITE_API_USERNAME=admin
VITE_API_PASSWORD=your_password

# Branding
VITE_APP_NAME=OpenJornada
VITE_APP_LOGO=/logo.png
```

### Custom Branding

You can customize the application with your own branding:

1. **App name**: `VITE_APP_NAME` variable
2. **Logo**: `VITE_APP_LOGO` variable (path to image in `/public`)
3. **Colors**: Modify in `tailwind.config.js`

## 🎨 Main Components

### Login (`Login.tsx`)
- Authentication form for workers
- Email/password validation
- Link to password recovery
- Responsive design with logo and branding

### Dashboard (`Dashboard.tsx`)
- Main menu with three options:
  - Create time record
  - Create incident
  - Settings (change password)
- Header with worker name and logout button

### CreateTimeRecord (`CreateTimeRecord.tsx`)
- Company selector (only companies associated with the worker)
- Single button that automatically determines clock-in or clock-out
- Validation: does not allow clock-in at company B if there is an open clock-in at company A
- Displays created record information
- Automatic timezone detection

### CreateIncident (`CreateIncident.tsx`)
- Form for reporting incidents
- Description field with validation
- Confirmation message on submit

### Absences and Leave (`AbsencesSection.tsx`)
- Request absences/leave (with half-day/hours and supporting document)
- View the available balance in real time
- Own history with status and cancellation
- Team calendar showing who is out
- The section only appears if the worker's company has the module enabled

### My Shifts (`MyShiftPlan.tsx`)
- Published shifts for the week, day by day, with times, shift name and color
- Week navigation and company selector when several companies have the module enabled
- Marks night shifts that end the next day
- Only shown if one of the worker's companies has shift planning enabled

### Settings (`Settings.tsx`)
- Password change form
- Validation: current password, new password (min. 6 characters)
- New password confirmation

### ForgotPassword (`ForgotPassword.tsx`)
- Password recovery request
- Sends email with reset token
- Rate limiting: maximum 3 attempts per hour

### ResetPassword (`ResetPassword.tsx`)
- Form to set new password
- Validates recovery token
- Automatic redirect to login after success

## 🔐 Authentication

The application uses a dual authentication system:

### 1. JWT Authentication (API)
- The webapp authenticates with the backend using `.env` credentials
- Obtains a JWT token that is automatically renewed
- Used for all API calls

### 2. Worker Authentication
- The worker authenticates with their personal email/password
- Credentials are sent in every request that requires identification
- No JWT is stored for the worker

### Token Auto-refresh

The API service (`api.ts`) includes an Axios interceptor that:
- Detects 401 (Unauthorized) responses
- Automatically renews the JWT token
- Retries the original request
- Handles authentication errors

## 🌐 Application Routes

```
/ → Login or Dashboard (depending on authentication state)
/forgot-password → Password recovery
/reset-password/:token → Reset password
```

## 📡 API Communication

### API Client (`services/api.ts`)

Singleton that manages all communications:

```typescript
// Create time record
apiService.createTimeRecord({
  email: 'worker@example.com',
  password: 'password123',
  company_id: 'company-id'
})

// Get worker companies
apiService.getWorkerCompanies(email, password)

// Create incident
apiService.createIncident({
  email: 'worker@example.com',
  password: 'password123',
  description: 'Incident description'
})

// Change password
apiService.changePassword({
  email: 'worker@example.com',
  current_password: 'old123',
  new_password: 'new456'
})

// Password recovery
apiService.forgotPassword({ email: 'worker@example.com' })

// Reset password
apiService.resetPassword({
  token: 'reset-token',
  new_password: 'new123'
})
```

## 🎨 Styles

### Tailwind CSS

The application uses Tailwind CSS for all styles:

```jsx
<button className="bg-blue-500 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded">
  Button
</button>
```

### Color Customization

Modify `tailwind.config.js` to change the palette:

```javascript
module.exports = {
  theme: {
    extend: {
      colors: {
        primary: '#3B82F6',
        secondary: '#64748B',
        // ...your colors
      }
    }
  }
}
```

## 🚀 Deployment

### Production Build

```bash
# Build
npm run build

# Output files will be in dist/
```

### Serve with Nginx

```nginx
server {
    listen 80;
    server_name app.openjornada.com;

    root /path/to/openjornada-webapp/dist;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

### 🐳 Docker Image

The official image is available on GitHub Container Registry:

```bash
# Latest version
docker pull ghcr.io/openjornada/openjornada-trabajadores:latest

# Specific version
docker pull ghcr.io/openjornada/openjornada-trabajadores:1.0.0
```

**Supported platforms:** linux/amd64, linux/arm64

### Docker Environment Variables

These variables are set in `docker-compose` and injected into `config.js` when the
container starts, so they can be changed **without rebuilding the image**:

| Variable | Description | Default |
|----------|-------------|---------|
| `VITE_API_URL` | API URL | (required) |
| `VITE_API_USERNAME` | User for JWT auth | (required) |
| `VITE_API_PASSWORD` | Password for JWT auth | (required) |
| `VITE_APP_NAME` | Application name | `OpenJornada` |
| `VITE_APP_LOGO` | Path to logo | `/logo.png` |

```yaml
# docker-compose.yml
services:
  webapp:
    image: ghcr.io/openjornada/openjornada-trabajadores:latest
    environment:
      - VITE_API_URL=https://my-domain.com/api
      - VITE_API_USERNAME=webapp-user
      - VITE_API_PASSWORD=my-secure-password
      - VITE_APP_NAME=My Company
      - VITE_APP_LOGO=/my-logo.png
```

#### Build-time Variable (requires an image rebuild)

Only `VITE_BASE_PATH` is fixed at build time:

| Variable | Description | Default |
|----------|-------------|---------|
| `VITE_BASE_PATH` | Base path for routing (e.g., `/trabajadores`) | `/` |

To change the `basePath`, update the variable in GitHub → Settings → Secrets and variables → Actions → Variables, and run the workflow. For a manual build, pass it as a build argument, e.g. `docker build --build-arg VITE_BASE_PATH=/trabajadores/ .`.

### How It Works

The entrypoint generates `config.js` from the runtime environment variables when the
container starts. `VITE_API_URL`, `VITE_API_USERNAME`, `VITE_API_PASSWORD`,
`VITE_APP_NAME`, and `VITE_APP_LOGO` no longer have any effect as build arguments; only
`VITE_BASE_PATH` is configured when building the image.

### Docker Compose

```bash
# Using docker-compose
docker-compose up -d

# Or build manually
docker build -t openjornada-trabajadores .
docker run -p 80:80 openjornada-trabajadores
```

## 🔍 Debugging

### View logs in browser console

The application shows detailed errors in the console:

```javascript
console.log('API Response:', response)
console.error('Error:', error)
```

### Verify environment variables

In development, verify that variables are loaded:

```javascript
console.log('API URL:', import.meta.env.VITE_API_URL)
```

## 🧪 Testing

```bash
# Run linter
npm run lint

# Type checking
npx tsc --noEmit
```

## 🌍 Internationalization

The app supports **Spanish, English and Catalan** via `i18next` + `react-i18next`
(fallback `es`). Catalogs live in `src/locales/{es,en,ca}.json` and are lazy-loaded per
locale. The UI language resolves through the chain
`Worker.language ?? Company.notification_language ?? browser ?? es` and is persisted on
the worker profile via `PATCH /api/workers/language` (requires password re-auth;
"Automatic" clears the preference and inherits the company language). Catalogs are
pre-cached by the service worker, so the translated UI works offline. API errors are
translated by `error_code` (registry in `openjornada-api/docs/error-codes.md`). To add
a new language, see [`docs/I18N.md`](../docs/I18N.md).

## 📱 Progressive Web App (PWA)

To convert to a PWA:

1. Install `vite-plugin-pwa`
2. Configure in `vite.config.ts`
3. Add manifest.json
4. Implement service worker

## 🎯 Future Improvements

- [ ] Offline mode with service workers
- [ ] Full PWA
- [ ] Push notifications
- [ ] Worker time record history
- [ ] Dark mode
- [ ] Multiple languages
- [ ] Automated tests
- [ ] Improved accessibility

## 🐛 Known Issues

None currently. Report issues on GitHub.

## 📄 License

GNU Affero General Public License v3.0 (AGPL-3.0) - See LICENSE file in the project root.

## 👨‍💻 Author

OpenJornada is a project developed by **[HappyAndroids](https://happyandroids.com)**.

## 🤝 Contributions

Contributions are welcome. Please open an issue before making large changes.

## 🔗 Links

- **Website**: [www.openjornada.es](https://www.openjornada.es)
- **Developed by**: [HappyAndroids](https://happyandroids.com)
- **Email**: info@openjornada.es

---

A project by [HappyAndroids](https://happyandroids.com) | [OpenJornada](https://www.openjornada.es)
