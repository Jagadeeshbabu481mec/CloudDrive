import { Authenticator, useAuthenticator } from '@aws-amplify/ui-react'
import '@aws-amplify/ui-react/styles.css'
import './AuthGate.css'

function AuthHeader() {
  return (
    <div className="auth-header">
      <div className="auth-logo">☁</div>
      <h1>Welcome to <span>CloudDrive</span></h1>
      <p>Your files. Your cloud. Your control.</p>
      <div className="auth-divider"></div>
      <h2>Secure Cloud Storage</h2>
      <p className="auth-subtitle">
        Store, manage and access your files anytime, anywhere.
      </p>
    </div>
  )
}

function AuthenticatedApp({ children }) {
  const { signOut, user } = useAuthenticator()

  return (
    <>
      <div className="logout-container">
        <span className="user-email">
          {user?.signInDetails?.loginId || 'User'}
        </span>

        <button onClick={signOut}>
          Logout
        </button>
      </div>

      {children}
    </>
  )
}

export default function AuthGate({ children }) {
  return (
    <div className="auth-page">

      <div className="auth-decoration decoration-one"></div>
      <div className="auth-decoration decoration-two"></div>

      <Authenticator
        components={{
          Header: AuthHeader,
        }}
        formFields={{
          signUp: {
            password: {
              label: 'Password',
              placeholder: 'Create a strong password',
              descriptiveText:
                'Minimum 8 characters, uppercase, lowercase, number and special character.',
            },
          },
        }}
      >
        <AuthenticatedApp>
          {children}
        </AuthenticatedApp>
      </Authenticator>

    </div>
  )
}