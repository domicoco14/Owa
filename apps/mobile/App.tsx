import React, { useState, useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  SafeAreaView,
  Animated,
  Dimensions,
  Image,
  TextInput,
} from 'react-native';

const { width, height } = Dimensions.get('window');

export default function App() {
  const [screenState, setScreenState] = useState<'SPLASH' | 'WELCOME' | 'AUTH'>('SPLASH');
  
  // Auth Form State
  const [phone, setPhone] = useState('');
  const [isPassenger, setIsPassenger] = useState(true);

  // Animations
  const splashOpacity = useState(new Animated.Value(0))[0];
  const splashScale = useState(new Animated.Value(0.85))[0];
  const contentFade = useState(new Animated.Value(0))[0];
  const pulseAnim = useState(new Animated.Value(1))[0];

  useEffect(() => {
    // 1. Splash Screen Fade In
    Animated.parallel([
      Animated.timing(splashOpacity, {
        toValue: 1,
        duration: 1000,
        useNativeDriver: true,
      }),
      Animated.spring(splashScale, {
        toValue: 1,
        friction: 6,
        tension: 40,
        useNativeDriver: true,
      }),
    ]).start();

    // Pulse animation for splash loading
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.1,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
        }),
      ])
    ).start();

    // 2. Transition from Splash to Welcome after 2.8 seconds
    const timer = setTimeout(() => {
      Animated.timing(splashOpacity, {
        toValue: 0,
        duration: 500,
        useNativeDriver: true,
      }).start(() => {
        setScreenState('WELCOME');
        Animated.timing(contentFade, {
          toValue: 1,
          duration: 600,
          useNativeDriver: true,
        }).start();
      });
    }, 2800);

    return () => clearTimeout(timer);
  }, []);

  return (
    <SafeAreaView style={styles.mainContainer}>
      <StatusBar style="light" />

      {/* ───────────────────────────────────────────────────────────── */}
      {/* 1. SLEEK ÓWÀ SPLASH SCREEN                                     */}
      {/* ───────────────────────────────────────────────────────────── */}
      {screenState === 'SPLASH' && (
        <Animated.View
          style={[
            styles.splashContainer,
            { opacity: splashOpacity, transform: [{ scale: splashScale }] },
          ]}
        >
          {/* Ambient Glow Background Circles */}
          <View style={styles.ambientGlowPrimary} />
          <View style={styles.ambientGlowSecondary} />

          {/* Ówà Brand Logo */}
          <Animated.View style={[styles.logoWrapper, { transform: [{ scale: pulseAnim }] }]}>
            <View style={styles.logoBadge}>
              <Text style={styles.logoAccentMark}>`</Text>
              <Text style={styles.logoText}>Ówà</Text>
            </View>
          </Animated.View>

          <Text style={styles.splashTagline}>Every way to move.</Text>

          {/* Lime Green Loading Indicator Bar */}
          <View style={styles.loadingTrack}>
            <Animated.View style={styles.loadingBar} />
          </View>
        </Animated.View>
      )}

      {/* ───────────────────────────────────────────────────────────── */}
      {/* 2. WELCOME & ONBOARDING SCREEN                                 */}
      {/* ───────────────────────────────────────────────────────────── */}
      {screenState === 'WELCOME' && (
        <Animated.View style={[styles.welcomeContainer, { opacity: contentFade }]}>
          
          {/* Header Bar */}
          <View style={styles.headerBar}>
            <Text style={styles.headerBrand}>Ówà</Text>
            <TouchableOpacity style={styles.languagePill}>
              <Text style={styles.languageText}>🇳🇬 EN</Text>
            </TouchableOpacity>
          </View>

          {/* Hero Section */}
          <View style={styles.heroBox}>
            <View style={styles.heroBadge}>
              <Text style={styles.heroBadgeText}>⚡ PROMAX MOBILITY</Text>
            </View>
            <Text style={styles.heroTitle}>
              One app. {'\n'}
              <Text style={styles.heroTitleHighlight}>Every way to move.</Text>
            </Text>
            <Text style={styles.heroSubText}>
              Book instant rides, split fares with commuters, or earn as a driver across Nigeria.
            </Text>
          </View>

          {/* Feature Highlights Grid */}
          <View style={styles.featureGrid}>
            <View style={styles.featureCard}>
              <Text style={styles.featureIcon}>🚗</Text>
              <View>
                <Text style={styles.featureCardTitle}>Fair Bidding</Text>
                <Text style={styles.featureCardSub}>You choose your price</Text>
              </View>
            </View>

            <View style={styles.featureCard}>
              <Text style={styles.featureIcon}>🛡️</Text>
              <View>
                <Text style={styles.featureCardTitle}>100% Verified</Text>
                <Text style={styles.featureCardSub}>Safety & Red SOS</Text>
              </View>
            </View>

            <View style={styles.featureCard}>
              <Text style={styles.featureIcon}>👥</Text>
              <View>
                <Text style={styles.featureCardTitle}>Smart Pool</Text>
                <Text style={styles.featureCardSub}>Split fares up to 50%</Text>
              </View>
            </View>
          </View>

          {/* Bottom Actions */}
          <View style={styles.bottomActionArea}>
            <TouchableOpacity
              activeOpacity={0.8}
              style={styles.limePrimaryButton}
              onPress={() => setScreenState('AUTH')}
            >
              <Text style={styles.limeButtonText}>Get Started</Text>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.7}
              style={styles.secondaryGhostButton}
              onPress={() => setScreenState('AUTH')}
            >
              <Text style={styles.secondaryGhostText}>Already have an account? Sign In</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      )}

      {/* ───────────────────────────────────────────────────────────── */}
      {/* 3. PHONE AUTH & ROLE SELECTOR SCREEN                          */}
      {/* ───────────────────────────────────────────────────────────── */}
      {screenState === 'AUTH' && (
        <View style={styles.authContainer}>
          <TouchableOpacity onPress={() => setScreenState('WELCOME')} style={styles.backButton}>
            <Text style={styles.backButtonText}>← Back</Text>
          </TouchableOpacity>

          <Text style={styles.authTitle}>Enter your phone number</Text>
          <Text style={styles.authSub}>We will send a code to confirm your number.</Text>

          {/* Mode Switcher Pill */}
          <View style={styles.modeToggleContainer}>
            <TouchableOpacity
              style={[styles.modeTab, isPassenger && styles.modeTabActive]}
              onPress={() => setIsPassenger(true)}
            >
              <Text style={[styles.modeTabText, isPassenger && styles.modeTabTextActive]}>
                Passenger
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.modeTab, !isPassenger && styles.modeTabActive]}
              onPress={() => setIsPassenger(false)}
            >
              <Text style={[styles.modeTabText, !isPassenger && styles.modeTabTextActive]}>
                Driver Mode
              </Text>
            </TouchableOpacity>
          </View>

          {/* Phone Input Box */}
          <View style={styles.phoneInputRow}>
            <View style={styles.countryBadge}>
              <Text style={styles.countryFlag}>🇳🇬 +234</Text>
            </View>
            <TextInput
              style={styles.phoneInput}
              placeholder="701 409 8126"
              placeholderTextColor="#64748B"
              keyboardType="phone-pad"
              value={phone}
              onChangeText={setPhone}
              maxLength={10}
            />
          </View>

          <TouchableOpacity activeOpacity={0.8} style={styles.limePrimaryButton}>
            <Text style={styles.limeButtonText}>Continue</Text>
          </TouchableOpacity>

          <Text style={styles.termsNotice}>
            By continuing, you agree to Ówà's Terms of Service and Privacy Policy.
          </Text>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  mainContainer: {
    flex: 1,
    backgroundColor: '#0B0F19',
  },

  /* SPLASH STYLES */
  splashContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    backgroundColor: '#0B0F19',
  },
  ambientGlowPrimary: {
    position: 'absolute',
    width: width * 0.9,
    height: width * 0.9,
    borderRadius: width * 0.45,
    backgroundColor: 'rgba(59, 130, 246, 0.12)',
    top: height * 0.25,
  },
  ambientGlowSecondary: {
    position: 'absolute',
    width: width * 0.7,
    height: width * 0.7,
    borderRadius: width * 0.35,
    backgroundColor: 'rgba(198, 255, 0, 0.08)',
    bottom: height * 0.2,
  },
  logoWrapper: {
    marginBottom: 16,
  },
  logoBadge: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  logoAccentMark: {
    fontSize: 48,
    fontWeight: '900',
    color: '#C6FF00',
    marginRight: -4,
  },
  logoText: {
    fontSize: 64,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: -2,
  },
  splashTagline: {
    fontSize: 18,
    fontWeight: '600',
    color: '#94A3B8',
    letterSpacing: -0.5,
    marginBottom: 48,
  },
  loadingTrack: {
    width: 140,
    height: 4,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 2,
    overflow: 'hidden',
  },
  loadingBar: {
    width: '60%',
    height: '100%',
    backgroundColor: '#C6FF00',
    borderRadius: 2,
  },

  /* WELCOME STYLES */
  welcomeContainer: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 32,
    justifyContent: 'space-between',
  },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
  },
  headerBrand: {
    fontSize: 28,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  languagePill: {
    backgroundColor: 'rgba(255,255,255,0.08)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
  },
  languageText: {
    color: '#E2E8F0',
    fontSize: 13,
    fontWeight: '700',
  },
  heroBox: {
    marginTop: 20,
  },
  heroBadge: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(198, 255, 0, 0.15)',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(198, 255, 0, 0.3)',
    marginBottom: 16,
  },
  heroBadgeText: {
    color: '#C6FF00',
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1,
  },
  heroTitle: {
    fontSize: 42,
    fontWeight: '900',
    color: '#FFFFFF',
    lineHeight: 48,
    letterSpacing: -1,
    marginBottom: 12,
  },
  heroTitleHighlight: {
    color: '#C6FF00',
  },
  heroSubText: {
    fontSize: 15,
    fontWeight: '500',
    color: '#94A3B8',
    lineHeight: 22,
  },

  /* FEATURE GRID */
  featureGrid: {
    gap: 12,
  },
  featureCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    padding: 16,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    gap: 14,
  },
  featureIcon: {
    fontSize: 24,
  },
  featureCardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  featureCardSub: {
    fontSize: 13,
    fontWeight: '500',
    color: '#64748B',
    marginTop: 2,
  },

  /* BOTTOM ACTIONS */
  bottomActionArea: {
    gap: 12,
    marginTop: 16,
  },
  limePrimaryButton: {
    backgroundColor: '#C6FF00',
    paddingVertical: 18,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#C6FF00',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 8,
  },
  limeButtonText: {
    color: '#0F172A',
    fontSize: 18,
    fontWeight: '900',
    letterSpacing: -0.3,
  },
  secondaryGhostButton: {
    paddingVertical: 12,
    alignItems: 'center',
  },
  secondaryGhostText: {
    color: '#94A3B8',
    fontSize: 14,
    fontWeight: '600',
  },

  /* AUTH STYLES */
  authContainer: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 24,
  },
  backButton: {
    marginBottom: 24,
  },
  backButtonText: {
    color: '#94A3B8',
    fontSize: 16,
    fontWeight: '700',
  },
  authTitle: {
    fontSize: 28,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: -0.5,
    marginBottom: 8,
  },
  authSub: {
    fontSize: 14,
    color: '#64748B',
    fontWeight: '500',
    marginBottom: 24,
  },
  modeToggleContainer: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: 18,
    padding: 4,
    marginBottom: 24,
  },
  modeTab: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderRadius: 14,
  },
  modeTabActive: {
    backgroundColor: '#FFFFFF',
  },
  modeTabText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#94A3B8',
  },
  modeTabTextActive: {
    color: '#0F172A',
  },
  phoneInputRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 24,
  },
  countryBadge: {
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 18,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  countryFlag: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  phoneInput: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 18,
    paddingHorizontal: 20,
    paddingVertical: 16,
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  termsNotice: {
    fontSize: 12,
    color: '#475569',
    textAlign: 'center',
    marginTop: 16,
    lineHeight: 18,
  },
});
