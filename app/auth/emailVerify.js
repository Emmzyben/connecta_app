import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useLocalSearchParams } from 'expo-router';
import { useUser } from '../../hooks/UserContext';
import LoadingIndicator from '../../components/LoadingIndicator';
import { BASE_URL } from '../../config/baseUrl';

const API_URL = `${BASE_URL}/auth`;

export default function EmailVerificationScreen() {
  const { email } = useLocalSearchParams();
  const router = useRouter();
  const { user, updateUserData, loading: userLoading } = useUser();

  const [code, setCode] = useState(['', '', '', '']);
  const [loading, setLoading] = useState(false);
  const [countdown, setCountdown] = useState(60);
  const [resendEnabled, setResendEnabled] = useState(false);
  const [error, setError] = useState('');

  const inputs = useRef([]);
  const timerRef = useRef(null);

  const isCodeComplete = code.every(d => d !== '');

  // Send verification code and start countdown
  useEffect(() => {
    if (user?.id && email) {
      sendVerificationCode();
      startCountdown();
    }
    return () => clearInterval(timerRef.current);
  }, [user, email]);

  const sendVerificationCode = async () => {
    setError('');
    try {
      const res = await fetch(`${API_URL}/send-verification`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${user.token}`, // <-- Add token here
        },
        body: JSON.stringify({ email }),
      });

      const data = await res.json();

      if (!res.ok) throw new Error(data.error || 'Failed to send verification code');

      setResendEnabled(false);
      setCountdown(60);
      startCountdown();
    } catch (err) {
      console.error('Error sending code:', err);
      setError(err.message);
    }
  };

  const handleVerify = async () => {
    if (!user?.id) return;
    setLoading(true);
    setError('');

    try {
      const enteredCode = code.join('');
      const res = await fetch(`${API_URL}/verify-email`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${user.token}`, // <-- Add token here
        },
        body: JSON.stringify({ code: enteredCode }), // userId not needed
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Verification failed');

      await updateUserData({ emailVerified: 'verified' });

      if (user.profileCompleted === 'pending') {
        router.replace('/onboarding');
      } else {
        router.replace('/tabs');
      }
    } catch (err) {
      console.error('Verification error:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };


  const startCountdown = () => {
    timerRef.current = setInterval(() => {
      setCountdown(prev => {
        if (prev <= 1) {
          clearInterval(timerRef.current);
          setResendEnabled(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const handleChange = (text, index) => {
    if (text.length > 1) return;
    const newCode = [...code];
    newCode[index] = text;
    setCode(newCode);

    if (text && index < 3) inputs.current[index + 1].focus();
  };

  const handleKeyPress = ({ nativeEvent }, index) => {
    if (nativeEvent.key === 'Backspace' && code[index] === '' && index > 0) {
      inputs.current[index - 1].focus();
    }
  };



  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="white" />
      <View style={styles.header}>
        <View style={styles.placeholder} />
      </View>

      <View style={styles.content}>
        <Text style={styles.title}>Email Verification</Text>
        <Text style={styles.subtitle}>
          Enter the 4-digit verification code sent to {email}.
        </Text>

        {error ? <Text style={styles.errorText}>{error}</Text> : null}

        <View style={styles.inputRow}>
          {code.map((digit, index) => (
            <TextInput
              key={index}
              ref={el => (inputs.current[index] = el)}
              style={styles.inputBox}
              keyboardType="numeric"
              maxLength={1}
              value={digit}
              onChangeText={text => handleChange(text, index)}
              onKeyPress={e => handleKeyPress(e, index)}
            />
          ))}
        </View>

        <TouchableOpacity
          style={[styles.button, (loading || userLoading || !isCodeComplete) && styles.buttonDisabled]}
          onPress={handleVerify}
          disabled={loading || userLoading || !isCodeComplete}
        >
          <Text style={styles.buttonText}>
            {loading || userLoading ? <LoadingIndicator size={24} /> : 'Verify'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          disabled={!resendEnabled}
          onPress={sendVerificationCode}
        >
          <Text style={[styles.resendText, !resendEnabled && styles.resendDisabled]}>
            {resendEnabled ? 'Resend Code' : `Resend in ${countdown}s`}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f7f2f2ff' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 50,
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  headerTitle: { fontSize: 18, fontWeight: '600', color: '#333' },
  placeholder: { width: 34 },
  content: { paddingHorizontal: 30, paddingTop: 40, flex: 1 },
  title: { fontSize: 28, fontWeight: 'bold', color: '#333', marginBottom: 15 },
  subtitle: { fontSize: 16, color: '#666', marginBottom: 40, lineHeight: 24 },
  errorText: { color: 'red', fontSize: 14, marginBottom: 20, textAlign: 'center' },
  inputRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 30 },
  inputBox: {
    width: 60, height: 60, borderRadius: 12, backgroundColor: '#fff',
    textAlign: 'center', fontSize: 24, fontWeight: '600', color: '#333',
    borderWidth: 1, borderColor: '#ddd',
  },
  button: {
    backgroundColor: '#FF6B7A', paddingVertical: 15, borderRadius: 12,
    alignItems: 'center', marginTop: 10, height: 50,
  },
  buttonDisabled: { opacity: 0.5 },
  buttonText: { color: 'white', fontSize: 18, fontWeight: 'bold' },
  resendText: { color: '#FF6B7A', fontSize: 16, fontWeight: '500', textAlign: 'center', marginTop: 20 },
  resendDisabled: { opacity: 0.5 },
});
