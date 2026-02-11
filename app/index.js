import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  StatusBar,
  Image,
  ImageBackground,
  useWindowDimensions,
} from 'react-native';
import LoadingIndicator from '../components/LoadingIndicator';
import { useRouter } from 'expo-router';
import { useUser } from '../hooks/UserContext';

export default function WelcomeScreen() {
  const router = useRouter();
  const { user, loading, isAuthenticated } = useUser();
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [hasRedirected, setHasRedirected] = useState(false);
  useEffect(() => {

    const timer = setTimeout(() => {
      setCheckingAuth(false);
    }, 1000);

    return () => clearTimeout(timer);
  }, []);



  useEffect(() => {
    if (!loading && !checkingAuth && !hasRedirected) {
      if (isAuthenticated && user) {
        setHasRedirected(true);

        if (user.emailVerified === "unverified") {
          router.replace({
            pathname: "/auth/emailVerify",
            params: { email: user.email },
          });
        } else if (user.profileCompleted === "pending") {
          router.replace("/onboarding");
        } else {
          console.log("moving to tabs");
          router.replace("/tabs");
        }
      } else {
        console.log("User not authenticated, staying on welcome screen");
      }
    }
  }, [loading, checkingAuth, isAuthenticated, user, hasRedirected]); // Added hasRedirected to prevent infinite loop

  if (checkingAuth || loading) {
    return (
      <View style={styles.loadingContainer}>
        <LoadingIndicator size={120} />
        <Text style={styles.loadingText}>Connecta...</Text>
      </View>
    );
  }

  // Show welcome screen if not authenticated
  if (!isAuthenticated) {
    return (
      <View style={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
        <ImageBackground
          source={require('../assets/images/background.png')}
          style={styles.background}
          resizeMode="cover"
        >
          <View style={styles.overlay} />

          <View style={styles.content}>
            <View style={styles.logoContainer}>
              <Image
                source={require('../assets/images/logo.png')}
                style={styles.logoImage}
                resizeMode="contain"
              />
              <Text style={styles.tagline}>Get Started now</Text>
              <Text style={styles.subtitle}>
                Create an account to connect with people around you and make new friends.
              </Text>
            </View>

            <View style={styles.buttonContainer}>
              <TouchableOpacity
                style={styles.secondaryButton}
                onPress={() => router.push('/auth/signin')}
              >
                <Text style={styles.secondaryButtonText}>Log In</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.primaryButton}
                onPress={() => router.push('/auth/signup')}
              >
                <Text style={styles.primaryButtonText}>Sign Up</Text>
              </TouchableOpacity>
            </View>
          </View>
        </ImageBackground>
      </View>
    );
  }

  return (
    <View style={styles.loadingContainer}>
      <LoadingIndicator size={120} />
      <Text style={styles.loadingText}>connecta...</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  background: {
    flex: 1,
    width: '100%',
    height: '100%',
    position: 'relative',
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#000',
  },
  loadingText: {
    fontSize: 18,
    color: '#fff',
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 30,
    zIndex: 2,
    marginTop: 100,
  },
  logoContainer: {
    alignItems: 'center',
    marginBottom: 60,
  },
  logoImage: {
    width: 120,
    height: 60,
    marginBottom: 30,
    backgroundColor: 'rgba(255, 255, 255, 0.76)',
    padding: 10,
    borderRadius: 10,
  },
  tagline: {
    fontSize: 24,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 16,
    color: '#fff',
    textAlign: 'center',
    lineHeight: 22,
  },
  buttonContainer: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 15,
  },
  primaryButton: {
    backgroundColor: '#FF6B7A',
    paddingVertical: 15,
    paddingHorizontal: 30,
    borderRadius: 25,
    alignItems: 'center',
    flex: 1,
  },
  primaryButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  secondaryButton: {
    backgroundColor: 'rgba(255,255,255,0.3)',
    paddingVertical: 15,
    paddingHorizontal: 30,
    borderRadius: 25,
    alignItems: 'center',
    flex: 1,
  },
  secondaryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
