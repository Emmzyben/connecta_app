import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  StatusBar,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import {
  ArrowLeft,
  Crown,
  Check,
  Star,
  Heart,
  Eye,
  Globe,
  CreditCard,
} from 'lucide-react-native';
import { useStripe } from '@stripe/stripe-react-native';
import { initStripe } from '@stripe/stripe-react-native';
import LoadingIndicator from '../../components/LoadingIndicator';
import { useUser } from '../../hooks/UserContext';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { BASE_URL } from '../../config/baseUrl';

export default function SubscriptionScreen() {
  const router = useRouter();
  const { user, refetchUser } = useUser();
  const [subscription, setSubscription] = useState(null);
  const [selectedPlan, setSelectedPlan] = useState('monthly');
  const [loading, setLoading] = useState(false);
  const { initPaymentSheet, presentPaymentSheet } = useStripe();

  useEffect(() => {
    initStripe({
      publishableKey:
        'pk_test_51RGIq0Px4jMLWg3xQ82Jxon0abs00azl6tdFb7Box68QY2NQNMi4upHnzeAmzQ6V1jXIgmsmbsSqRwpiBfSKJj7a00Xct5FI10',
    });
  }, []);

  const premiumFeatures = [
    { icon: Heart, title: 'Unlimited Likes', description: 'Like as many profiles as you want' },
    { icon: Eye, title: 'See Who Likes You', description: 'View all your admirers instantly' },
    { icon: Check, title: 'Unlimited chat', description: 'Chat without limitations' },
    { icon: Crown, title: 'Priority Support', description: 'Get faster customer support' },
  ];

  const subscriptionPlans = [
    { id: 'monthly', title: 'Monthly', price: '$4.99', amount: 999, duration: 30 },
    { id: 'quarterly', title: '3 Months', price: '$14.99', amount: 2499, duration: 90 },
    { id: 'yearly', title: 'Annual', price: '$49.99', amount: 7999, duration: 365 },
  ];


  useEffect(() => {
    const fetchSubscription = async () => {
      if (!user?.id) return;

      try {
        const token = await AsyncStorage.getItem('token');
        if (!token) return;

        const response = await fetch(`${BASE_URL}/subscription`, {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        });

        if (!response.ok) {
          throw new Error('Failed to fetch subscription');
        }

        const data = await response.json();
        setSubscription(data.subscription);
      } catch (error) {
        console.error('Error fetching subscription:', error);
        setSubscription(null);
      }
    };

    fetchSubscription();

    // Set up polling to check for subscription updates every 30 seconds
    const interval = setInterval(fetchSubscription, 30000);

    return () => clearInterval(interval);
  }, [user]);

  const handleSubscribe = async () => {
    if (!user?.id) {
      Alert.alert('Error', 'User not found. Please log in again.');
      return;
    }

    setLoading(true);
    try {
      const plan = subscriptionPlans.find((p) => p.id === selectedPlan);
      if (!plan) throw new Error('Invalid plan selected');

      const response = await fetch('https://connecta.uk/create-payment-intent.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user.id,
          amount: plan.amount,
          duration: plan.duration,
          planId: plan.id,
        }),
      });

      const data = await response.json();
      console.log('Server response:', data);

      const { clientSecret, error } = data;
      if (error) throw new Error(error);

      const initSheet = await initPaymentSheet({
        paymentIntentClientSecret: clientSecret,
        merchantDisplayName: 'Connecta Premium',
      });
      if (initSheet.error) throw new Error(initSheet.error.message);

      const paymentResult = await presentPaymentSheet();
      if (paymentResult.error) {
        Alert.alert('Payment Failed', paymentResult.error.message);
      } else {
        await refetchUser()
        Alert.alert('Success!', 'Your premium subscription is now active.');
      }
    } catch (err) {
      Alert.alert('Error', err.message);
    } finally {
      setLoading(false);
    }
  };







  const renderFeature = (feature) => (
    <View key={feature.title} style={styles.featureItem}>
      <View style={styles.featureIcon}>
        <feature.icon size={24} color="#FF1493" />
      </View>
      <View style={styles.featureContent}>
        <Text style={styles.featureTitle}>{feature.title}</Text>
        <Text style={styles.featureDescription}>{feature.description}</Text>
      </View>
    </View>
  );

  const renderPlan = (plan) => (
    <TouchableOpacity
      key={plan.id}
      style={[
        styles.planCard,
        selectedPlan === plan.id && styles.planCardSelected,
        plan.popular && styles.planCardPopular,
      ]}
      onPress={() => setSelectedPlan(plan.id)}
    >
      {plan.popular && (
        <View style={styles.popularBadge}>
          <Text style={styles.popularText}>Most Popular</Text>
        </View>
      )}

      <Text style={styles.planTitle}>{plan.title}</Text>
      <View style={styles.planPricing}>
        <Text style={styles.planPrice}>{plan.price}</Text>
        <Text style={styles.planPeriod}>{plan.period}</Text>
      </View>

      {plan.savings && (
        <Text style={styles.planSavings}>{plan.savings}</Text>
      )}

      <View style={styles.planSelector}>
        <View style={[
          styles.radioButton,
          selectedPlan === plan.id && styles.radioButtonSelected,
        ]}>
          {selectedPlan === plan.id && (
            <View style={styles.radioButtonInner} />
          )}
        </View>
      </View>
    </TouchableOpacity>
  );

  if (subscription?.status === 'active') {
    return (
      <LinearGradient colors={['#FF69B4', '#FF1493']} style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <ArrowLeft size={24} color="white" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Subscription</Text>
          <View style={styles.placeholder} />
        </View>

        <View style={styles.content}>
          <ScrollView showsVerticalScrollIndicator={false}>
            <View style={styles.activeSubscriptionCard}>
              <Crown size={40} color="#FFD700" />
              <Text style={styles.activeTitle}>Connecta Premium Active</Text>
              <Text style={styles.activeSubtitle}>
                Your subscription expires on {subscription?.endDate
                  ? new Date(subscription.endDate * 1000).toLocaleDateString()
                  : "Unknown"}

              </Text>

              <View style={styles.subscriptionDetails}>
                <Text style={styles.detailLabel}>Plan: {subscription.plan}</Text>
                <Text style={styles.detailLabel}>Status: {subscription.status}</Text>
              </View>


            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Premium Features</Text>
              {premiumFeatures.map(renderFeature)}
            </View>
          </ScrollView>
        </View>
      </LinearGradient>

    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#FF6B7A" />
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <ArrowLeft size={24} color="white" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Upgrade to Premium</Text>
        <View style={styles.placeholder} />
      </View>

      <View style={styles.content}>
        <ScrollView showsVerticalScrollIndicator={false}>
          <View style={styles.premiumHeader}>
            <Crown size={60} color="#FFD700" />
            <Text style={styles.premiumTitle}>Connecta Premium</Text>
            <Text style={styles.premiumSubtitle}>
              Unlock all features and find your perfect match faster
            </Text>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Premium Features</Text>
            {premiumFeatures.map(renderFeature)}
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Choose Your Plan</Text>
            {subscriptionPlans.map(renderPlan)}
          </View>

          <TouchableOpacity
            style={[styles.subscribeButton, loading && styles.buttonDisabled]}
            onPress={handleSubscribe}
            disabled={loading}
          >
            <CreditCard size={20} color="white" />
            <Text style={styles.subscribeButtonText}>
              {loading ? <LoadingIndicator size={24} /> : 'Subscribe Now'}
            </Text>
          </TouchableOpacity>


        </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'white',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FF6B7A',
    paddingTop: 50,
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  backButton: {
    padding: 5,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: 'white',
  },
  placeholder: {
    width: 34,
  },
  content: {
    flex: 1,
    backgroundColor: 'white',
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    paddingTop: 20,
  },
  premiumHeader: {
    alignItems: 'center',
    paddingHorizontal: 20,
    marginBottom: 30,
  },
  premiumTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 15,
    marginBottom: 10,
  },
  premiumSubtitle: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    lineHeight: 22,
  },
  section: {
    paddingHorizontal: 20,
    marginBottom: 30,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 20,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    borderRadius: 15,
    padding: 20,
    marginBottom: 15,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
  },
  featureIcon: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#f8f9fa',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
  },
  featureContent: {
    flex: 1,
  },
  featureTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 5,
  },
  featureDescription: {
    fontSize: 14,
    color: '#666',
  },
  planCard: {
    backgroundColor: 'white',
    borderRadius: 15,
    padding: 20,
    marginBottom: 15,
    borderWidth: 2,
    borderColor: '#f0f0f0',
    position: 'relative',
  },
  planCardSelected: {
    borderColor: '#FF1493',
  },
  planCardPopular: {
    borderColor: '#FFD700',
  },
  popularBadge: {
    position: 'absolute',
    top: -10,
    left: 20,
    backgroundColor: '#FFD700',
    paddingHorizontal: 15,
    paddingVertical: 5,
    borderRadius: 15,
  },
  popularText: {
    color: 'white',
    fontSize: 12,
    fontWeight: 'bold',
  },
  planTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 10,
  },
  planPricing: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginBottom: 10,
  },
  planPrice: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#FF6B7A',
  },
  planPeriod: {
    fontSize: 16,
    color: '#666',
    marginLeft: 5,
  },
  planSavings: {
    fontSize: 14,
    color: '#4CAF50',
    fontWeight: 'bold',
    marginBottom: 15,
  },
  planSelector: {
    position: 'absolute',
    top: 20,
    right: 20,
  },
  radioButton: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#ddd',
    justifyContent: 'center',
    alignItems: 'center',
  },
  radioButtonSelected: {
    borderColor: '#FF6B7A',
  },
  radioButtonInner: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#FF6B7A',
  },
  subscribeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FF6B7A',
    paddingVertical: 18,
    marginHorizontal: 20,
    borderRadius: 15,
    marginBottom: 20,
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  subscribeButtonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
    marginLeft: 10,
  },
  disclaimer: {
    fontSize: 12,
    color: '#999',
    textAlign: 'center',
    paddingHorizontal: 20,
    marginBottom: 30,
    lineHeight: 18,
  },
  activeSubscriptionCard: {
    alignItems: 'center',
    backgroundColor: 'white',
    borderRadius: 20,
    padding: 30,
    marginHorizontal: 20,
    marginBottom: 30,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
  },
  activeTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 15,
    marginBottom: 10,
  },
  activeSubtitle: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginBottom: 20,
  },
  subscriptionDetails: {
    alignItems: 'center',
    marginBottom: 20,
  },
  detailLabel: {
    fontSize: 14,
    color: '#666',
    marginBottom: 5,
  },
  manageButton: {
    backgroundColor: '#FF6B7A',
    paddingVertical: 12,
    paddingHorizontal: 30,
    borderRadius: 25,
  },
  manageButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
});