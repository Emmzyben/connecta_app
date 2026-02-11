import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Alert,
  Linking,StatusBar
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { 
  ArrowLeft, 
  MessageCircle, 
  Mail, 
  Phone, 
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Send
} from 'lucide-react-native';

export default function HelpSupportScreen() {
  const router = useRouter();
  const [expandedFAQ, setExpandedFAQ] = useState(null);
 
  
  const faqData = [
    {
      id: 1,
      question: 'How do I create a profile?',
      answer: 'After signing up, you\'ll be guided through our onboarding process where you can add your photos, interests, and preferences. Make sure to complete all steps for the best matching experience.',
    },
    {
      id: 2,
      question: 'How does matching work?',
      answer: 'Our matching algorithm considers your preferences, interests, location, and relationship goals to suggest compatible profiles.',
    },
    {
      id: 3,
      question: 'Can I change my location?',
      answer: 'Yes, you can update your location in the profile settings.',
    },
    {
      id: 4,
      question: 'How do I report inappropriate behavior?',
      answer: 'You can report users by submiting their profile information to support with your complaint. We take all reports seriously and will investigate promptly.',
    },
    {
      id: 5,
      question: 'What is Connecta Premium?',
      answer: 'Connecta Premium offers unlimited likes, unlimited chat, and priority support. You can upgrade in the subscription settings.',
    },
    {
      id: 6,
      question: 'How do I delete my account?',
      answer: 'You can delete your account in Settings > Account & Security > Delete Account. Please note this action is permanent and cannot be undone.',
    },
  ];

  const contactOptions = [
    {
      title: 'Live Chat',
      subtitle: 'Chat with our support team',
      icon: MessageCircle,
      action: () => Alert.alert('Live Chat', 'Live chat feature coming soon!'),
    },
    {
      title: 'Email Support',
      subtitle: 'support@connecta.uk',
      icon: Mail,
      action: () => Linking.openURL('mailto:support@connecta.uk'),
    },
    {
      title: 'Phone Support',
      subtitle: '+234 705 719 9111',
      icon: Phone,
      action: () => Linking.openURL('tel:+234 705 719 9111'),
    },
  ];

  const handleFAQToggle = (id) => {
    setExpandedFAQ(expandedFAQ === id ? null : id);
  };
const openLink = async (url) => {
  try {
    const supported = await Linking.canOpenURL(url);
    if (supported) {
      await Linking.openURL(url);
    } else {
      console.warn(`Don't know how to open URI: ${url}`);
    }
  } catch (error) {
    console.error('An error occurred', error);
  }
};



  const renderFAQItem = (item) => (
    <View key={item.id} style={styles.faqItem}>
      <TouchableOpacity
        style={styles.faqQuestion}
        onPress={() => handleFAQToggle(item.id)}
      >
        <Text style={styles.faqQuestionText}>{item.question}</Text>
        {expandedFAQ === item.id ? (
          <ChevronUp size={20} color="#666" />
        ) : (
          <ChevronDown size={20} color="#666" />
        )}
      </TouchableOpacity>
      {expandedFAQ === item.id && (
        <View style={styles.faqAnswer}>
          <Text style={styles.faqAnswerText}>{item.answer}</Text>
        </View>
      )}
    </View>
  );

  const renderContactOption = (option) => (
    <TouchableOpacity
      key={option.title}
      style={styles.contactOption}
      onPress={option.action}
    >
      <View style={styles.contactIcon}>
        <option.icon size={24} color="#FF1493" />
      </View>
      <View style={styles.contactContent}>
        <Text style={styles.contactTitle}>{option.title}</Text>
        <Text style={styles.contactSubtitle}>{option.subtitle}</Text>
      </View>
      <ChevronRight size={20} color="#999" />
    </TouchableOpacity>
  );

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
        <Text style={styles.headerTitle}>Help & Support</Text>
        <View style={styles.placeholder} />
      </View>

      <View style={styles.content}>
        <ScrollView showsVerticalScrollIndicator={false}>
          {/* Contact Options */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Contact Us</Text>
            {contactOptions.map(renderContactOption)}
          </View>

          {/* FAQ Section */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Frequently Asked Questions</Text>
            {faqData.map(renderFAQItem)}
          </View>

        

          {/* Additional Resources */}
        <View style={styles.section}>
      <Text style={styles.sectionTitle}>Additional Resources</Text>

      <TouchableOpacity 
        style={styles.resourceItem} 
        onPress={() => openLink('https://connecta.uk/privacy')}
      >
        <Text style={styles.resourceTitle}>Privacy Policy</Text>
        <ChevronRight size={20} color="#999" />
      </TouchableOpacity>

      <TouchableOpacity 
        style={styles.resourceItem} 
        onPress={() => openLink('https://connecta.uk/terms')}
      >
        <Text style={styles.resourceTitle}>Terms of Service</Text>
        <ChevronRight size={20} color="#999" />
      </TouchableOpacity>

      <TouchableOpacity 
        style={styles.resourceItem} 
        onPress={() => openLink('https://connecta.uk/safety')}
      >
        <Text style={styles.resourceTitle}>Safety Tips</Text>
        <ChevronRight size={20} color="#999" />
      </TouchableOpacity>
    
          </View>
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
  contactOption: {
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
  contactIcon: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#f8f9fa',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
  },
  contactContent: {
    flex: 1,
  },
  contactTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 5,
  },
  contactSubtitle: {
    fontSize: 14,
    color: '#666',
  },
  faqItem: {
    backgroundColor: 'white',
    borderRadius: 15,
    marginBottom: 15,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
  },
  faqQuestion: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
  },
  faqQuestionText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    flex: 1,
    marginRight: 10,
  },
  faqAnswer: {
    paddingHorizontal: 20,
    paddingBottom: 20,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  faqAnswerText: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
    marginTop: 15,
  },
  input: {
    backgroundColor: '#f8f9fa',
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderRadius: 10,
    fontSize: 16,
    marginBottom: 15,
  },
  messageInput: {
    height: 120,
  },
  submitButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FF6B7A',
    paddingVertical: 15,
    borderRadius: 10,
    marginTop: 10,
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  submitButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 10,
  },
  resourceItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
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
  resourceTitle: {
    fontSize: 16,
    color: '#333',
  },
});