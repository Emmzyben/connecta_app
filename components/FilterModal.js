import React from "react";
import {
  Modal,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  TouchableWithoutFeedback,
  Keyboard,
  StyleSheet,
} from "react-native";
import { MaterialIcons } from "@expo/vector-icons";

export default function FilterModal({ visible, onClose, filters, setFilters }) {
  const genderOptions = ["", "Male", "Female"]; 

  return (
    <Modal
      animationType="slide"
      transparent
      visible={visible}
      onRequestClose={onClose}
    >
      {/* Overlay */}
      <View style={styles.modalOverlay}>
        <KeyboardAvoidingView
          style={styles.keyboardWrap}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
        >
          <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
            <View style={styles.modalContent}>
              {/* Close button */}
              <TouchableOpacity style={styles.closeIcon} onPress={onClose}>
                <MaterialIcons name="close" size={26} color="#444" />
              </TouchableOpacity>

              {/* Scrollable inputs */}
              <ScrollView
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
              >
                <Text style={styles.modalTitle}>Filter Matches</Text>

                <TextInput
                  style={styles.filterInput}
                  placeholder="Minimum Age"
                  placeholderTextColor="#888"
                  value={filters.minAge}
                  onChangeText={(text) =>
                    setFilters((prev) => ({ ...prev, minAge: text }))
                  }
                  keyboardType="numeric"
                />

                <TextInput
                  style={styles.filterInput}
                  placeholder="Maximum Age"
                  placeholderTextColor="#888"
                  value={filters.maxAge}
                  onChangeText={(text) =>
                    setFilters((prev) => ({ ...prev, maxAge: text }))
                  }
                  keyboardType="numeric"
                />

                <Text style={styles.sectionLabel}>Gender</Text>
                <View style={styles.genderRow}>
                  {genderOptions.map((option, idx) => (
                    <TouchableOpacity
                      key={idx}
                      style={[
                        styles.genderOption,
                        filters.gender === option && styles.genderOptionSelected,
                      ]}
                      onPress={() =>
                        setFilters((prev) => ({ ...prev, gender: option }))
                      }
                    >
                      <Text
                        style={[
                          styles.genderOptionText,
                          filters.gender === option &&
                            styles.genderOptionTextSelected,
                        ]}
                      >
                        {option === "" ? "Any" : option}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </ScrollView>

              {/* Fixed bottom buttons */}
              <View style={styles.modalButtons}>
                <TouchableOpacity
                  style={styles.clearButton}
                  onPress={() =>
                    setFilters({
                      minAge: "",
                      maxAge: "",
                      gender: "",
                    })
                  }
                >
                  <Text style={styles.clearButtonText}>Clear</Text>
                </TouchableOpacity>

                <TouchableOpacity style={styles.applyButton} onPress={onClose}>
                  <Text style={styles.applyButtonText}>Apply</Text>
                </TouchableOpacity>
              </View>
            </View>
          </TouchableWithoutFeedback>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  keyboardWrap: {
    width: "100%",
    alignItems: "center",
  },
  modalContent: {
    width: "90%",
    maxWidth: 520,
    minWidth: 280,
    backgroundColor: "#fff",
    borderRadius: 14,
    padding: 18,
    position: "relative",
  },
  closeIcon: {
    position: "absolute",
    top: 10,
    right: 10,
    zIndex: 1,
    padding: 4,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "700",
    textAlign: "center",
    marginBottom: 12,
  },
  filterInput: {
    borderWidth: 1,
    borderColor: "#e0e0e0",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 12,
    fontSize: 16,
    color: "#111",
    backgroundColor: "#fff",
  },
  sectionLabel: {
    marginTop: 6,
    marginBottom: 8,
    fontSize: 14,
    fontWeight: "600",
  },
  genderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 14,
  },
  genderOption: {
    flex: 1,
    paddingVertical: 10,
    marginHorizontal: 5,
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 8,
    alignItems: "center",
    backgroundColor: "#fafafa",
  },
  genderOptionSelected: {
    backgroundColor: "#FF1493",
    borderColor: "#FF1493",
  },
  genderOptionText: { color: "#222" },
  genderOptionTextSelected: { color: "#fff", fontWeight: "700" },

  modalButtons: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 18,
  },
  clearButton: {
    backgroundColor: "#ddd",
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 10,
    flex: 1,
    marginRight: 10,
  },
  clearButtonText: {
    color: "#333",
    fontWeight: "700",
    textAlign: "center",
  },
  applyButton: {
    backgroundColor: "#FF1493",
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 10,
    flex: 1,
    marginLeft: 10,
  },
  applyButtonText: {
    color: "#fff",
    fontWeight: "700",
    textAlign: "center",
  },
});
