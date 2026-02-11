import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Alert,
  Modal,
  TouchableOpacity,
  FlatList,
  TextInput,
} from "react-native";
import LoadingIndicator from "./LoadingIndicator";

const API_KEY =
  "aHRVZ3pFcDl2dmtFMDJzdkV1Wms2QjNZUHRFV1dsSzhpR2VZd29KcQ==";
const API_BASE = "https://api.countrystatecity.in/v1";

const LocationPicker = ({ onChange }) => {
  const [countries, setCountries] = useState([]);
  const [states, setStates] = useState([]);
  const [cities, setCities] = useState([]);

  const [selectedCountry, setSelectedCountry] = useState("");
  const [selectedState, setSelectedState] = useState("");
  const [selectedCity, setSelectedCity] = useState("");

  const [isManualCountry, setIsManualCountry] = useState(false);
  const [isManualState, setIsManualState] = useState(false);
  const [isManualCity, setIsManualCity] = useState(false);

  const [manualCountryName, setManualCountryName] = useState("");
  const [manualStateName, setManualStateName] = useState("");
  const [manualCityName, setManualCityName] = useState("");

  const [loading, setLoading] = useState(false);

  const [showCountryModal, setShowCountryModal] = useState(false);
  const [showStateModal, setShowStateModal] = useState(false);
  const [showCityModal, setShowCityModal] = useState(false);

  const [searchCountry, setSearchCountry] = useState("");



  useEffect(() => {
    fetchCountries();
  }, []);

  const fetchCountries = async () => {
    try {
      setLoading(true);
      const res = await fetch(`${API_BASE}/countries`, {
        headers: { "X-CSCAPI-KEY": API_KEY },
      });
      const json = await res.json();
      setCountries(json);
    } catch (err) {
      Alert.alert("Error", "Failed to load countries");
    } finally {
      setLoading(false);
    }
  };

  const fetchStates = async (countryCode) => {
    try {
      setLoading(true);
      const res = await fetch(
        `${API_BASE}/countries/${countryCode}/states`,
        {
          headers: { "X-CSCAPI-KEY": API_KEY },
        }
      );
      const json = await res.json();
      setStates(json);
    } catch (err) {
      Alert.alert("Error", "Failed to load states");
    } finally {
      setLoading(false);
    }
  };

  const fetchCities = async (countryCode, stateCode) => {
    try {
      setLoading(true);
      const res = await fetch(
        `${API_BASE}/countries/${countryCode}/states/${stateCode}/cities`,
        {
          headers: { "X-CSCAPI-KEY": API_KEY },
        }
      );
      const json = await res.json();
      setCities(json);
    } catch (err) {
      Alert.alert("Error", "Failed to load cities");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (selectedCountry) {
      setStates([]);
      setCities([]);
      setSelectedState("");
      setSelectedCity("");
      fetchStates(selectedCountry);
    }
  }, [selectedCountry]);

  useEffect(() => {
    if (selectedState) {
      setCities([]);
      setSelectedCity("");
      fetchCities(selectedCountry, selectedState);
    }
  }, [selectedState]);

  useEffect(() => {
    const countryVal = isManualCountry ? manualCountryName : countries.find((c) => c.iso2 === selectedCountry)?.name;
    const stateVal = isManualState ? manualStateName : states.find((s) => s.iso2 === selectedState)?.name;
    const cityVal = isManualCity ? manualCityName : selectedCity;

    if (countryVal && stateVal && cityVal) {
      onChange({ country: countryVal, state: stateVal, city: cityVal });
    }
  }, [selectedCountry, selectedState, selectedCity, isManualCountry, isManualState, isManualCity, manualCountryName, manualStateName, manualCityName, countries, states]);

  const renderModal = (visible, setVisible, data, onSelect, title, searchable = false) => {
    const filteredData =
      searchable && searchCountry
        ? data.filter((item) =>
          item.name.toLowerCase().includes(searchCountry.toLowerCase())
        )
        : data;

    return (
      <Modal visible={visible} animationType="slide">
        <View style={styles.modalContainer}>
          <Text style={styles.modalTitle}>{title}</Text>

          {searchable && (
            <TextInput
              style={styles.searchInput}
              placeholder="Search..."
              value={searchCountry}
              onChangeText={setSearchCountry}
            />
          )}

          <FlatList
            data={filteredData}
            keyExtractor={(item, index) => index.toString()}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={styles.option}
                onPress={() => {
                  onSelect(item);
                  setVisible(false);
                }}
              >
                <Text style={styles.optionText}>{item.name}</Text>
              </TouchableOpacity>
            )}
          />
          <TouchableOpacity
            style={styles.closeButton}
            onPress={() => setVisible(false)}
          >
            <Text style={styles.closeText}>Close</Text>
          </TouchableOpacity>
        </View>
      </Modal>
    );
  };

  return (
    <View style={styles.container}>
      <Text style={styles.label}>Select Country:</Text>
      {isManualCountry ? (
        <TextInput
          style={styles.selector}
          placeholder="Type Country Name"
          value={manualCountryName}
          onChangeText={setManualCountryName}
        />
      ) : (
        <TouchableOpacity
          style={styles.selector}
          onPress={() => setShowCountryModal(true)}
        >
          <Text>
            {selectedCountry
              ? countries.find((c) => c.iso2 === selectedCountry)?.name
              : "-- Select Country --"}
          </Text>
        </TouchableOpacity>
      )}
      <TouchableOpacity onPress={() => {
        const nextManual = !isManualCountry;
        setIsManualCountry(nextManual);
        if (nextManual) {
          setSelectedCountry("");
          setStates([]);
          setIsManualState(true);
          setIsManualCity(true);
        }
      }}>
        <Text style={styles.manualLink}>
          {isManualCountry ? "Switch to List" : "Can't find? Type manually"}
        </Text>
      </TouchableOpacity>

      {(selectedCountry || isManualCountry) ? (
        <>
          <Text style={[styles.label, { marginTop: 15 }]}>Select State:</Text>
          {isManualState ? (
            <TextInput
              style={styles.selector}
              placeholder="Type State Name"
              value={manualStateName}
              onChangeText={setManualStateName}
            />
          ) : (
            <TouchableOpacity
              style={styles.selector}
              onPress={() => setShowStateModal(true)}
            >
              <Text>
                {selectedState
                  ? states.find((s) => s.iso2 === selectedState)?.name
                  : "-- Select State --"}
              </Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity onPress={() => {
            const nextManual = !isManualState;
            setIsManualState(nextManual);
            if (nextManual) {
              setSelectedState("");
              setCities([]);
              setIsManualCity(true);
            }
          }}>
            <Text style={styles.manualLink}>
              {isManualState ? "Switch to List" : "Can't find? Type manually"}
            </Text>
          </TouchableOpacity>
        </>
      ) : null}

      {(selectedState || isManualState) ? (
        <>
          <Text style={[styles.label, { marginTop: 15 }]}>Select City:</Text>
          {isManualCity ? (
            <TextInput
              style={styles.selector}
              placeholder="Type City Name"
              value={manualCityName}
              onChangeText={setManualCityName}
            />
          ) : (
            <TouchableOpacity
              style={styles.selector}
              onPress={() => setShowCityModal(true)}
            >
              <Text>
                {selectedCity || "-- Select City --"}
              </Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity onPress={() => {
            const nextManual = !isManualCity;
            setIsManualCity(nextManual);
            if (nextManual) {
              setSelectedCity("");
            }
          }}>
            <Text style={styles.manualLink}>
              {isManualCity ? "Switch to List" : "Can't find? Type manually"}
            </Text>
          </TouchableOpacity>
        </>
      ) : null}

      {loading && (
        <View style={{ marginTop: 10 }}>
          <LoadingIndicator size={40} />
        </View>
      )}

      {renderModal(showCountryModal, setShowCountryModal, countries, (item) =>
        setSelectedCountry(item.iso2), "Select Country", true)}

      {renderModal(showStateModal, setShowStateModal, states, (item) =>
        setSelectedState(item.iso2), "Select State")}

      {renderModal(showCityModal, setShowCityModal, cities, (item) =>
        setSelectedCity(item.name), "Select City")}
    </View>
  );
};

export default LocationPicker;

const styles = StyleSheet.create({
  container: {
    backgroundColor: "#fff",
    borderRadius: 20,
    padding: 15,
    marginTop: 10,
  },
  label: {
    fontSize: 16,
    color: "#500013",
    marginBottom: 5,
    fontWeight: "500",
  },
  selector: {
    backgroundColor: "#f9f9f9",
    borderWidth: 1,
    borderColor: "#FF6B7A",
    borderRadius: 10,
    padding: 12,
    marginBottom: 15,
  },
  modalContainer: {
    flex: 1,
    padding: 20,
    backgroundColor: "#fff",
    marginTop: 30,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 15,
  },
  manualLink: {
    fontSize: 12,
    color: "#FF6B7A",
    textDecorationLine: "underline",
    marginBottom: 15,
    textAlign: "right",
  },
  searchInput: {
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 8,
    padding: 10,
    marginBottom: 15,
  },
  option: {
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
  },
  optionText: {
    fontSize: 16,
  },
  closeButton: {
    backgroundColor: "#FF6B7A",
    padding: 12,
    borderRadius: 10,
    marginTop: 15,
    alignItems: "center",
  },
  closeText: {
    color: "#fff",
    fontWeight: "bold",
  },
});
