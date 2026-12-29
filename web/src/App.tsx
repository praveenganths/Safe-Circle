
import { useEffect, useState, type FormEvent } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from './supabase'
import './App.css'

function App() {
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)
  const [mode, setMode] = useState<'home' | 'register' | 'login'>('home')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  const [familyName, setFamilyName] = useState('')
  const [showCreateFamily, setShowCreateFamily] = useState(false)

  const [inviteCode, setInviteCode] = useState('')
  const [showJoinFamily, setShowJoinFamily] = useState(false)

  useEffect(() => {
    let active = true

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, next) => {
      if (active) {
        setSession(next)
        setLoading(false)
      }
    })

    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [])

  function open(next: 'home' | 'register' | 'login') {
    setMessage('')
    setPassword('')
    setMode(next)
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    setBusy(true)
    setMessage('')

    try {
      if (mode === 'register') {
        const { error } = await supabase.auth.signUp({
          email,
          password,
        })

        setMessage(
          error?.message ??
            'Check your email for confirmation if required.'
        )
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        })

        if (error) setMessage(error.message)
      }
    } catch {
      setMessage('Could not connect. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  async function logout() {
    const { error } = await supabase.auth.signOut()

    if (error) {
      setMessage(error.message)
    } else {
      open('home')
      setShowCreateFamily(false)
      setShowJoinFamily(false)
    }
  }

  async function createFamily(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!familyName.trim() || busy) return

    setBusy(true)
    setMessage('')

    try {
      const { data, error } = await supabase.rpc('create_family', {
        family_name: familyName.trim(),
      })

      if (error) throw error

      const code = data?.[0]?.invitation_code

      if (!code) {
        throw new Error('No invitation code returned.')
      }

      setMessage(
        `Family created successfully! Invitation code: ${code}`
      )

      setShowCreateFamily(false)
      setFamilyName('')
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : 'Could not create family.'
      )
    } finally {
      setBusy(false)
    }
  }

  async function joinFamily(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!inviteCode.trim() || busy) return

    setBusy(true)
    setMessage('')

    try {
      const { data, error } = await supabase.rpc('join_family', {
        invitation_code_input: inviteCode.trim(),
      })

      if (error) throw error

      const result = data?.[0]

      if (!result) {
        throw new Error('No response received from the server.')
      }

      setMessage(
        `Join request sent to ${result.family_name}. Status: ${result.request_status}.`
      )

      setShowJoinFamily(false)
      setInviteCode('')
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : 'Could not submit join request.'
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="landing">
      <div className="hero">
        <div className="brand">SafeCircle</div>

        {loading ? (
          <p>Loading session…</p>
        ) : session ? (
          <>
            <h2>Family dashboard</h2>

            <p>Signed in as {session.user.email}</p>

            {showCreateFamily ? (
              <form
                style={{
                  display: 'grid',
                  gap: 12,
                  maxWidth: 360,
                }}
                onSubmit={createFamily}
              >
                <label>
                  Family name
                  <input
                    required
                    maxLength={80}
                    value={familyName}
                    onChange={event =>
                      setFamilyName(event.target.value)
                    }
                    placeholder="Enter your family name"
                  />
                </label>

                <p>
                  {familyName.trim()
                    ? `Preview: ${familyName.trim()}`
                    : 'Enter a name to preview it.'}
                </p>

                <button
                  type="submit"
                  disabled={!familyName.trim() || busy}
                >
                  {busy ? 'Please wait…' : 'Create family'}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setShowCreateFamily(false)
                    setFamilyName('')
                  }}
                >
                  Cancel
                </button>
              </form>
            ) : showJoinFamily ? (
              <form
                style={{
                  display: 'grid',
                  gap: 12,
                  maxWidth: 360,
                }}
                onSubmit={joinFamily}
              >
                <label>
                  Family invitation code
                  <input
                    required
                    maxLength={32}
                    value={inviteCode}
                    onChange={event =>
                      setInviteCode(event.target.value.toUpperCase())
                    }
                    placeholder="Enter 32-character invitation code"
                  />
                </label>

                <button
                  type="submit"
                  disabled={!inviteCode.trim() || busy}
                >
                  {busy ? 'Please wait…' : 'Request to join'}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setShowJoinFamily(false)
                    setInviteCode('')
                  }}
                >
                  Cancel
                </button>
              </form>
            ) : (
              <div className="actions">
                <button
                  onClick={() => {
                    setMessage('')
                    setShowCreateFamily(true)
                  }}
                >
                  Create family
                </button>

                <button
                  className="secondary"
                  onClick={() => {
                    setMessage('')
                    setShowJoinFamily(true)
                  }}
                >
                  Join family
                </button>
              </div>
            )}

            {message && <p role="status">{message}</p>}

            <div className="actions">
              <button className="secondary" onClick={logout}>
                Log out
              </button>
            </div>
          </>
        ) : mode === 'home' ? (
          <>
            <h1>Stay connected with your family.</h1>

            <p>
              A private family space for live location sharing,
              SOS alerts, messaging and important documents.
            </p>

            <div className="actions">
              <button onClick={() => open('register')}>
                Create an account
              </button>

              <button
                className="secondary"
                onClick={() => open('login')}
              >
                Log in
              </button>
            </div>
          </>
        ) : (
          <>
            <h2>
              {mode === 'register' ? 'Create an account' : 'Log in'}
            </h2>

            <form
              onSubmit={submit}
              style={{
                display: 'grid',
                gap: 12,
                maxWidth: 360,
              }}
            >
              <label>
                Email
                <input
                  type="email"
                  required
                  value={email}
                  onChange={event => setEmail(event.target.value)}
                />
              </label>

              <label>
                Password
                <input
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  autoComplete={
                    mode === 'register'
                      ? 'new-password'
                      : 'current-password'
                  }
                  onChange={event => setPassword(event.target.value)}
                />
              </label>

              <div className="actions">
                <button disabled={busy} type="submit">
                  {busy
                    ? 'Please wait…'
                    : mode === 'register'
                      ? 'Register'
                      : 'Log in'}
                </button>

                <button
                  className="secondary"
                  type="button"
                  onClick={() => open('home')}
                >
                  Back
                </button>
              </div>
            </form>

            {message && <p role="status">{message}</p>}
          </>
        )}
      </div>
    </main>
  )
}

export default App
