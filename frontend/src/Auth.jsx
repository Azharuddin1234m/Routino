
import React, { useState } from 'react'
import { supabase } from './supabase'

export default function Auth() {
  const [isSignup, setIsSignup] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')

  const handleAuth = async (e) => {
    e.preventDefault()
    setLoading(true)
    setMessage('')

    try {
      if (isSignup) {
        const { data, error } = await supabase.auth.signUp({
          email,
          password
        })

        if (error) throw error

        setMessage(
          data.session
            ? 'Account created successfully!'
            : 'Account created. Check your email to confirm it.'
        )
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password
        })

        if (error) throw error

        setMessage('Login successful!')
      }
    } catch (error) {
      setMessage(error.message)
    } finally {
      setLoading(false)
    }
  }

  const resetPassword = async () => {
    if (!email) {
      setMessage('Enter your email address first.')
      return
    }

    const { error } = await supabase.auth.resetPasswordForEmail(email)

    setMessage(
      error ? error.message : 'Password reset email sent. Check your inbox.'
    )
  }

  return (
    <div style={{
      minHeight: '100vh',
      background: '#090909',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: 20,
      color: 'white',
      fontFamily: 'Arial, sans-serif'
    }}>
      <form onSubmit={handleAuth} style={{
        width: '100%',
        maxWidth: 400,
        background: '#151515',
        padding: 35,
        borderRadius: 16,
        border: '1px solid #333',
        boxShadow: '0 10px 40px #000'
      }}>
        <h1 style={{ textAlign: 'center', color: '#ef3333' }}>
          ROUTINO
        </h1>

        <p style={{ textAlign: 'center', color: '#aaa' }}>
          Your Smart AI Routine Assistant
        </p>

        <h2 style={{ textAlign: 'center', marginTop: 30 }}>
          {isSignup ? 'Create Account' : 'Welcome Back'}
        </h2>

        <label>Email Address</label>
        <input
          type="email"
          value={email}
          onChange={e => setEmail(e.target.value)}
          placeholder="Enter your email"
          required
          style={inputStyle}
        />

        <label>Password</label>
        <input
          type="password"
          value={password}
          onChange={e => setPassword(e.target.value)}
          placeholder="Enter your password"
          minLength={6}
          required
          style={inputStyle}
        />

        {!isSignup && (
          <button
            type="button"
            onClick={resetPassword}
            style={linkStyle}
          >
            Forgot Password?
          </button>
        )}

        <button type="submit" disabled={loading} style={buttonStyle}>
          {loading
            ? 'Please wait...'
            : isSignup
              ? 'Create Account'
              : 'Login'}
        </button>

        {message && (
          <p style={{ textAlign: 'center', color: '#ff7777' }}>
            {message}
          </p>
        )}

        <p style={{ textAlign: 'center', color: '#aaa', marginTop: 25 }}>
          {isSignup ? 'Already have an account?' : "Don't have an account?"}
          <button
            type="button"
            onClick={() => {
              setIsSignup(!isSignup)
              setMessage('')
            }}
            style={linkStyle}
          >
            {isSignup ? ' Login' : ' Sign Up'}
          </button>
        </p>
      </form>
    </div>
  )
}

const inputStyle = {
  width: '100%',
  boxSizing: 'border-box',
  padding: 13,
  margin: '10px 0 20px',
  background: '#242424',
  border: '1px solid #444',
  borderRadius: 8,
  color: 'white',
  outline: 'none'
}

const buttonStyle = {
  width: '100%',
  padding: 14,
  marginTop: 15,
  background: '#e52b2b',
  color: 'white',
  border: 'none',
  borderRadius: 8,
  fontWeight: 'bold',
  cursor: 'pointer'
}

const linkStyle = {
  background: 'none',
  border: 'none',
  color: '#ff4545',
  cursor: 'pointer',
  padding: 5
}
