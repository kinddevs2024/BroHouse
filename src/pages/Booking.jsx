import { useState, useEffect } from "react";
import { Button, Input } from "@material-tailwind/react";
import { Analytics } from "@vercel/analytics/react";
import {
  BOOKINGS_BASE_URL,
  API_ENDPOINTS,
  SERVICES_BASE_URL,
  AUTH_BASE_URL,
} from "../data/api";
import { contactInfo } from "../data/contact";
import Footer from "../components/Footer";
import { fetchWithTimeout } from "../utils/api";
import { useLanguage } from "../context/LanguageContext";
import { getTranslation } from "../data/translations";

function Booking() {
  const { language } = useLanguage();
  const t = (key) => getTranslation(language, key);
  const USE_OFFLINE_BOOKING = true;
  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState({
    barber_id: "",
    service_ids: [], // Changed to array for multiple selection
    date: "",
    time: "",
    first_name: "",
    last_name: "",
    phone: "",
  });
  const [services, setServices] = useState([]);
  const [categories, setCategories] = useState([]);
  const [barbers, setBarbers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [selectedBarber, setSelectedBarber] = useState(null);
  const [useCustomTime, setUseCustomTime] = useState(false);
  const [customTime, setCustomTime] = useState("");
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedCategory, setSelectedCategory] = useState("all"); // YouTube-style category filter

  const bookingDays = [
    "Sunday",
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
  ];
  const bookingShortDays = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
  const bookingMonths = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ];

  // Get today's date in YYYY-MM-DD format
  const today = new Date().toISOString().split("T")[0];

  // Set today's date as default on mount
  useEffect(() => {
    if (!formData.date) {
      setFormData((prev) => ({
        ...prev,
        date: today,
      }));
    }
  }, []);

  // Scroll to top whenever step changes
  useEffect(() => {
    window.scrollTo({
      top: 0,
      left: 0,
      behavior: "smooth",
    });
  }, [currentStep]);

  // Generate time slots by hours only (8:00 AM to 9:00 PM)
  const generateTimeSlotsByHour = () => {
    const slotsByHour = {};
    for (let hour = 8; hour <= 21; hour++) {
      const timeString = `${hour.toString().padStart(2, "0")}:00`;
      slotsByHour[hour] = [timeString];
    }
    return slotsByHour;
  };

  const timeSlotsByHour = generateTimeSlotsByHour();

  useEffect(() => {
    // Fetch services, categories, and barbers from API
    const fetchData = async () => {
      try {
        if (USE_OFFLINE_BOOKING) {
          setError("");
          setServices([
            {
              id: "xatna-lazer",
              _id: "xatna-lazer",
              name: "Laser circumcision",
              title: "Laser circumcision",
              price: "400,000 UZS",
              duration: "30",
            },
            {
              id: "xatna-eskicha",
              _id: "xatna-eskicha",
              name: "Traditional circumcision",
              title: "Traditional circumcision",
              price: "450,000 UZS",
              duration: "40",
            },
          ]);
          setCategories([
            { id: "xatna", _id: "xatna", name: "Circumcision" },
          ]);
          setBarbers([
            {
              id: "doctor-1",
              _id: "doctor-1",
              name: "Husanbek Mansurov",
              fullName: "Husanbek Mansurov",
            },
          ]);
          setLoading(false);
          return;
        }

        console.log(
          "Fetching services from:",
          `${SERVICES_BASE_URL}${API_ENDPOINTS.services}`
        );
        console.log(
          "Fetching categories from:",
          `${SERVICES_BASE_URL}${API_ENDPOINTS.serviceCategories}`
        );
        console.log(
          "Fetching barbers from:",
          `${AUTH_BASE_URL}${API_ENDPOINTS.createBarber}`
        );

        const [servicesRes, categoriesRes, barbersRes] = await Promise.all([
          fetchWithTimeout(
            `${SERVICES_BASE_URL}${API_ENDPOINTS.services}`,
            {
              method: "GET",
              headers: {
                Accept: "*/*",
                "Content-Type": "application/json",
              },
              mode: "cors",
            },
            5000
          ),
          fetchWithTimeout(
            `${SERVICES_BASE_URL}${API_ENDPOINTS.serviceCategories}`,
            {
              method: "GET",
              headers: {
                Accept: "*/*",
                "Content-Type": "application/json",
              },
              mode: "cors",
            },
            5000
          ),
          fetchWithTimeout(
            `${AUTH_BASE_URL}${API_ENDPOINTS.createBarber}`,
            {
              method: "GET",
              headers: {
                Accept: "*/*",
                "Content-Type": "application/json",
              },
              mode: "cors",
            },
            5000
          ),
        ]);

        console.log("Services response status:", servicesRes.status);
        console.log("Categories response status:", categoriesRes.status);
        console.log("Barbers response status:", barbersRes.status);

        if (!servicesRes.ok) {
          const errorText = await servicesRes.text();
          console.error("Services fetch error:", errorText);
          throw new Error(`Failed to fetch services: ${servicesRes.status}`);
        }

        if (!categoriesRes.ok) {
          console.warn("Categories fetch failed:", categoriesRes.status);
          // Categories are optional, so we don't throw an error
        }

        if (!barbersRes.ok) {
          const errorText = await barbersRes.text();
          console.error("Barbers fetch error:", errorText);
          throw new Error(`Failed to fetch barbers: ${barbersRes.status}`);
        }

        const servicesData = await servicesRes.json();
        const categoriesData = categoriesRes.ok ? await categoriesRes.json() : [];
        const barbersData = await barbersRes.json();

        console.log("Services data:", servicesData);
        console.log("Categories data:", categoriesData);
        console.log("Barbers data:", barbersData);
        
        // Debug: Log first service to see image fields
        if (servicesData && (Array.isArray(servicesData) ? servicesData : servicesData.data || servicesData.services || []).length > 0) {
          const firstService = Array.isArray(servicesData) ? servicesData[0] : (servicesData.data || servicesData.services || [])[0];
          console.log("First service image fields:", {
            image_url: firstService.image_url,
            imageUrl: firstService.imageUrl,
            image: firstService.image
          });
        }

        // Handle services response - API returns array directly
        let servicesList = Array.isArray(servicesData)
          ? servicesData
          : servicesData.data || servicesData.services || [];

        // Map services to include formatted price and preserve image URLs
        const mappedServices = (servicesList || []).map((service) => {
          // Get image URL and handle relative URLs
          let imageUrl = service.image_url || service.imageUrl || service.image || null;
          
          // If image URL is relative, make it absolute using the API base URL
          if (imageUrl && !imageUrl.startsWith('http') && !imageUrl.startsWith('//') && !imageUrl.startsWith('/')) {
            imageUrl = `${SERVICES_BASE_URL}${imageUrl.startsWith('/') ? '' : '/'}${imageUrl}`;
          } else if (imageUrl && imageUrl.startsWith('/') && !imageUrl.startsWith('//')) {
            // If it starts with /, prepend the base URL
            imageUrl = `${SERVICES_BASE_URL}${imageUrl}`;
          }

          return {
            ...service,
            _id: String(service.id),
            title: service.name,
            image_url: imageUrl,
            imageUrl: imageUrl,
            image: imageUrl,
            // Format price if it's a number string
            price: service.price
              ? `${parseFloat(service.price).toLocaleString("uz-UZ")} UZS`
              : "",
          };
        });

        setServices(mappedServices);

        // Handle categories response
        let categoriesList = Array.isArray(categoriesData)
          ? categoriesData
          : categoriesData.data || categoriesData.categories || [];
        setCategories(categoriesList);

        // Handle barbers response
        let barbersList = Array.isArray(barbersData)
          ? barbersData
          : barbersData.data || barbersData.barbers || [];

        // Map barbers to ensure _id exists
        const mappedBarbers = (barbersList || []).map((barber) => ({
          ...barber,
          _id: String(barber.id || barber._id),
          fullName: barber.name || barber.fullName || barber.full_name,
        }));

        setBarbers(mappedBarbers);
      } catch (err) {
        console.error("Error fetching data:", err);
        if (err.message && err.message.includes("timeout")) {
          setError(err.message || t("booking.errorNetwork"));
        } else {
          setError(t("booking.errorNetwork"));
        }
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(t("booking.errorStep1"));

    try {
      const payload = {
        phone_number: formData.phone,
        barber_id: formData.barber_id ? parseInt(formData.barber_id, 10) : null,
        service_ids: (formData.service_ids || []).map((id) => parseInt(id, 10)),
        date: formData.date || today,
        time: formData.time,
        client_name: `${formData.first_name} ${formData.last_name}`.trim(),
      };

      const response = await fetchWithTimeout(
        `${BOOKINGS_BASE_URL}${API_ENDPOINTS.bookings}`,
        {
          method: "POST",
          headers: {
            Accept: "*/*",
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
          mode: "cors",
        },
        5000
      );

      if (!response.ok) {
        const errorText = await response.text();
        console.error("Booking submit error:", errorText);
        throw new Error("Booking submission failed");
      }

      setSuccess(true);
      setFormData({
        barber_id: "",
        service_ids: [],
        date: today,
        time: "",
        first_name: "",
        last_name: "",
        phone: "",
      });
      setSelectedBarber(null);
      setCurrentStep(1);
    } catch (err) {
      console.error("Error submitting booking:", err);
      setError(err.message || "Booking submission failed");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleInputChange = (name, value) => {
    setFormData({
      ...formData,
      [name]: value,
    });
    if (error) setError(t("booking.errorStep2"));

    // When barber is selected, update selectedBarber state
    if (name === "barber_id") {
      const barber = barbers.find((b) => String(b.id || b._id) === value);
      setSelectedBarber(barber || null);
    }

    // When time is selected from preset hours, disable custom time
    if (name === "time" && !useCustomTime) {
      setUseCustomTime(false);
      setCustomTime("");
    }
  };

  // Handle service selection (toggle multiple services)
  const handleServiceToggle = (serviceId) => {
    const serviceIdString = String(serviceId);
    setFormData((prev) => {
      const currentIds = prev.service_ids || [];
      const isSelected = currentIds.includes(serviceIdString);

      if (isSelected) {
        // Remove service if already selected
        return {
          ...prev,
          service_ids: currentIds.filter((id) => id !== serviceIdString),
        };
      } else {
        // Add service if not selected
        return {
          ...prev,
          service_ids: [...currentIds, serviceIdString],
        };
      }
    });
    if (error) setError(t("booking.errorStep1"));
  };

  const handleCustomTimeChange = (value) => {
    setCustomTime(value);
    if (value) {
      // Validate custom time format (HH:MM)
      const timeRegex = /^([0-1][0-9]|2[0-3]):[0-5][0-9]$/;
      if (timeRegex.test(value)) {
        const [hours] = value.split(":").map(Number);
        // Check if time is within working hours (8:00 - 21:00)
        if (hours >= 8 && hours <= 21) {
          setFormData({
            ...formData,
            time: value,
          });
          setError(t("booking.errorStep2"));
        } else {
          setError(t("booking.errorTimeRange"));
        }
      } else if (value.length === 5) {
        setError(t("booking.errorTimeFormat"));
      }
    } else {
      setFormData({
        ...formData,
        time: "",
      });
    }
  };

  const toggleCustomTime = () => {
    setUseCustomTime(!useCustomTime);
    if (!useCustomTime) {
      // Switching to custom time - clear preset time
      setFormData({
        ...formData,
        time: "",
      });
      setCustomTime("");
    } else {
      // Switching back to preset hours - clear custom time
      setCustomTime("");
      setFormData({
        ...formData,
        time: "",
      });
    }
    setError("");
  };

  const handleNext = () => {
    if (currentStep === 1) {
      // Validate step 1: doctor, date, and time must be selected
      if (!formData.barber_id || !formData.date || !formData.time) {
        setError(t("booking.errorStep1"));
        return;
      }
      setCurrentStep(2);
    } else if (currentStep === 2) {
      // Validate step 2: at least one service must be selected
      if (!formData.service_ids || formData.service_ids.length === 0) {
        setError(t("booking.errorStep2"));
        return;
      }
      setCurrentStep(3);
    }
    setError("");
  };

  const handlePrevious = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
      setError("");
    }
  };

  // Format date for display
  const formatDateDisplay = (dateString) => {
    if (!dateString) return "";
    const date = new Date(dateString + "T00:00:00");
    return `${bookingDays[date.getDay()]}, ${date.getDate()} ${bookingMonths[date.getMonth()]}`;
  };

  // Calendar functions
  const getDaysInMonth = (date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay();

    const days = [];
    // Add empty cells for days before the first day of the month
    for (let i = 0; i < startingDayOfWeek; i++) {
      days.push(null);
    }
    // Add all days of the month
    for (let day = 1; day <= daysInMonth; day++) {
      days.push(day);
    }
    return days;
  };

  const handleDateSelect = (day) => {
    if (!day) return;
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    // Format date string manually to avoid timezone issues
    const dateString = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    setFormData((prev) => ({
      ...prev,
      date: dateString,
    }));
  };

  const handlePrevMonth = () => {
    setCurrentMonth(
      new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1)
    );
  };

  const handleNextMonth = () => {
    setCurrentMonth(
      new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1)
    );
  };

  const isDateSelected = (day) => {
    if (!day || !formData.date) return false;
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    // Format date string manually to avoid timezone issues
    const dateString = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    return formData.date === dateString;
  };

  const isDateToday = (day) => {
    if (!day) return false;
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    // Format date string manually to avoid timezone issues
    const dateString = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    return dateString === today;
  };

  const isDatePast = (day) => {
    if (!day) return false;
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    // Format date string manually to avoid timezone issues
    const dateString = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    return dateString < today;
  };

  const monthNames = bookingMonths;
  const dayNames = bookingShortDays;

  if (loading) {
    return (
      <div className="pt-16 sm:pt-20 md:pt-[92px] min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gold mx-auto mb-4"></div>
          <p className="text-white">{t("booking.loading")}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="pt-16 sm:pt-20 md:pt-[92px] min-h-screen bg-black">
      <section className="w-full py-8 sm:py-10 md:py-12 lg:py-16">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 md:px-8 lg:px-12 xl:px-[127px]">
          <div className="max-w-4xl mx-auto">
            <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-white mb-6 text-center">
              {t("booking.title")}
            </h1>

            {/* Step Indicator */}
            <div className="flex justify-center mb-8">
              <div className="flex items-center space-x-4">
                <div
                  className={`flex items-center ${
                    currentStep >= 1 ? "text-gold" : "text-[#DDDDDD]"
                  }`}>
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center border-2 ${
                      currentStep >= 1
                        ? "border-gold bg-gold text-black"
                        : "border-[#DDDDDD] bg-[#49535A]"
                    }`}>
                    {currentStep > 1 ? "?" : "1"}
                  </div>
                  <span className="ml-2 text-sm font-medium hidden sm:inline">{t("booking.step1")}</span>
                </div>
                <div
                  className={`w-12 h-0.5 ${
                    currentStep >= 2 ? "bg-gold" : "bg-[#DDDDDD]"
                  }`}></div>
                <div
                  className={`flex items-center ${
                    currentStep >= 2 ? "text-gold" : "text-[#DDDDDD]"
                  }`}>
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center border-2 ${
                      currentStep >= 2
                        ? "border-gold bg-gold text-black"
                        : "border-[#DDDDDD] bg-[#49535A]"
                    }`}>
                    {currentStep > 2 ? "?" : "2"}
                  </div>
                  <span className="ml-2 text-sm font-medium hidden sm:inline">{t("booking.step2")}</span>
                </div>
                <div
                  className={`w-12 h-0.5 ${
                    currentStep >= 3 ? "bg-gold" : "bg-[#DDDDDD]"
                  }`}></div>
                <div
                  className={`flex items-center ${
                    currentStep >= 3 ? "text-gold" : "text-[#DDDDDD]"
                  }`}>
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center border-2 ${
                      currentStep >= 3
                        ? "border-gold bg-gold text-black"
                        : "border-[#DDDDDD] bg-[#49535A]"
                    }`}>
                    3
                  </div>
                  <span className="ml-2 text-sm font-medium hidden sm:inline">{t("booking.step3")}</span>
                </div>
              </div>
            </div>

            {error && (
              <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg text-sm mb-4">
                {error}
              </div>
            )}

            {success && (
              <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded-lg text-sm mb-4">
                {t("booking.success")}
              </div>
            )}

            <div className="bg-[#49535A] border border-gold border-opacity-30 rounded-2xl sm:rounded-3xl p-6 sm:p-8 md:p-10 shadow-lg">
              {/* Step 1: Doctor and Time Selection */}
              {currentStep === 1 && (
                <div className="space-y-6">
                  <h2 className="text-xl sm:text-2xl font-bold text-white mb-2">
                    {t("booking.step1Title")}
                  </h2>

                  <div>
                    <label className="block text-sm font-medium text-white mb-2">
                      {t("booking.selectDoctor")}
                    </label>
                    <select
                      value={formData.barber_id}
                      onChange={(e) => handleInputChange("barber_id", e.target.value)}
                      className="w-full bg-[#222222] border border-gold border-opacity-30 text-white rounded-lg px-3 py-2">
                      <option value="">{t("booking.selectDoctor")}</option>
                      {barbers.map((barber) => (
                        <option key={barber._id} value={barber._id}>
                          {barber.fullName || barber.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-white mb-2">
                      {t("booking.selectDate")}
                    </label>
                    <div className="bg-[#222222] border border-gold border-opacity-30 rounded-lg p-4">
                      <div className="flex items-center justify-between mb-3">
                        <Button
                          type="button"
                          variant="text"
                          className="text-white"
                          onClick={handlePrevMonth}>
                          {"<"}
                        </Button>
                        <span className="text-white font-semibold">
                          {monthNames[currentMonth.getMonth()]} {currentMonth.getFullYear()}
                        </span>
                        <Button
                          type="button"
                          variant="text"
                          className="text-white"
                          onClick={handleNextMonth}>
                          {">"}
                        </Button>
                      </div>
                      <div className="grid grid-cols-7 gap-2 text-center text-xs text-[#DDDDDD] mb-2">
                        {dayNames.map((day) => (
                          <div key={day}>{day}</div>
                        ))}
                      </div>
                      <div className="grid grid-cols-7 gap-2">
                        {getDaysInMonth(currentMonth).map((day, idx) => {
                          if (!day) {
                            return <div key={`empty-${idx}`} />;
                          }
                          const isSelected = isDateSelected(day);
                          const isToday = isDateToday(day);
                          const isPast = isDatePast(day);
                          return (
                            <button
                              key={day}
                              type="button"
                              disabled={isPast}
                              onClick={() => handleDateSelect(day)}
                              className={`w-9 h-9 rounded-full text-sm ${
                                isSelected
                                  ? "bg-gold text-black"
                                  : isToday
                                  ? "border border-gold text-white"
                                  : "text-white"
                              } ${isPast ? "opacity-40 cursor-not-allowed" : "hover:bg-gold/20"}`}>
                              {day}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-white mb-2">
                      {t("booking.selectTime")}
                    </label>
                    <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2">
                      {Object.values(timeSlotsByHour).flat().map((slot) => (
                        <button
                          key={slot}
                          type="button"
                          onClick={() => handleInputChange("time", slot)}
                          className={`px-3 py-2 rounded-lg text-sm border ${
                            formData.time === slot
                              ? "bg-gold text-black border-gold"
                              : "border-gold border-opacity-30 text-white hover:bg-gold/10"
                          }`}>
                          {slot}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex justify-between pt-4">
                    <Button
                      type="button"
                      onClick={handlePrevious}
                      variant="outlined"
                      size="lg"
                      className="border-gold border-opacity-30 text-white hover:bg-gold hover:text-black">
                      {t("booking.back")}
                    </Button>
                    <Button
                      type="button"
                      onClick={handleNext}
                      size="lg"
                      className="bg-gold hover:bg-gold-dark text-black font-semibold">
                      {t("booking.next")}
                    </Button>
                  </div>
                </div>
              )}

              {/* Step 2: Service Selection */}
              {currentStep === 2 && (
                <div className="space-y-6">
                  <h2 className="text-xl sm:text-2xl font-bold text-white mb-4">
                    {t("booking.step2Title")}
                  </h2>

                  <div>
                    <label className="block text-sm font-medium text-white mb-3">
                      {t("booking.selectService")}
                      {formData.service_ids.length > 0 &&
                        `(${t("booking.selectedCount").replace("{count}", formData.service_ids.length)})`}
                    </label>

                    {categories.length > 0 && (
                      <div className="mb-6 overflow-x-auto pb-2">
                        <div className="flex gap-2 min-w-max">
                          <button
                            type="button"
                            onClick={() => setSelectedCategory("all")}
                            className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-all ${
                              selectedCategory === "all"
                                ? "bg-gold text-black shadow-md"
                                : "bg-[#222222] border border-gold border-opacity-30 text-white hover:bg-gold hover:text-black"
                            }`}>
                            {t("booking.allCategories")}
                          </button>

                          {categories.map((category) => {
                            const categoryId = String(category.id || category._id);
                            const isSelected = selectedCategory === categoryId;

                            return (
                              <button
                                key={categoryId}
                                type="button"
                                onClick={() => setSelectedCategory(categoryId)}
                                className={`px-4 py-2 rounded-full text-sm font-medium whitespace-nowrap transition-all flex items-center gap-2 ${
                                  isSelected
                                    ? "bg-gold text-black shadow-md"
                                    : "bg-[#222222] border border-gold border-opacity-30 text-white hover:bg-gold hover:text-black"
                                }`}>
                                {category.icon && <span>{category.icon}</span>}
                                <span>{category.name}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {(() => {
                        let filteredServices = services;

                        if (selectedCategory !== "all" && categories.length > 0) {
                          filteredServices = services.filter((service) => {
                            const serviceCategoryId = String(service.category_id);
                            return serviceCategoryId === selectedCategory;
                          });
                        }

                        if (filteredServices.length === 0) {
                          return (
                            <div className="col-span-2 text-center py-8 text-[#DDDDDD]">
                              <p>{t("booking.noServices")}</p>
                            </div>
                          );
                        }

                        return filteredServices.map((service) => {
                          const serviceId = String(service.id || service._id);
                          const isSelected =
                            formData.service_ids &&
                            formData.service_ids.includes(serviceId);
                          const serviceName =
                            service.name || service.title || "Service";
                          const servicePrice =
                            service.price ||
                            (service.price_raw
                              ? `${parseFloat(service.price_raw).toLocaleString(
                                  "uz-UZ"
                                )} UZS`
                              : "");
                          const serviceDuration = service.duration
                            ? `${service.duration} min`
                            : "";

                          const serviceImageUrl = service.image_url || service.imageUrl || service.image;

                          return (
                            <button
                              key={serviceId}
                              type="button"
                              onClick={() => handleServiceToggle(serviceId)}
                              className={`p-4 rounded-lg border-2 transition-all text-left relative overflow-hidden ${
                                isSelected
                                  ? "border-gold bg-gold/10"
                                  : "border-gold border-opacity-30 bg-[#222222] hover:border-gold/50"
                              }`}>
                              {serviceImageUrl ? (
                                <div className="w-full h-32 mb-3 rounded-lg overflow-hidden bg-gray-100 relative">
                                  <img
                                    src={serviceImageUrl}
                                    alt={serviceName}
                                    className="w-full h-full object-cover"
                                    onError={(e) => {
                                      e.target.parentElement.style.display = 'none';
                                    }}
                                    loading="lazy"
                                  />
                                </div>
                              ) : null}

                              <div
                                className={`absolute top-3 right-3 w-6 h-6 rounded border-2 flex items-center justify-center z-10 ${
                                  isSelected
                                    ? "border-gold bg-gold"
                                    : "border-gold border-opacity-30 bg-[#49535A]"
                                }`}>
                                {isSelected && (
                                  <svg
                                    className="w-4 h-4 text-white"
                                    fill="currentColor"
                                    viewBox="0 0 20 20">
                                    <path
                                      fillRule="evenodd"
                                      d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                                      clipRule="evenodd"
                                    />
                                  </svg>
                                )}
                              </div>
                              <h3 className="font-bold text-lg text-white mb-1 pr-8">
                                {serviceName}
                              </h3>
                              {servicePrice && (
                                <p className="text-sm font-semibold text-gold mb-1">
                                  {servicePrice}
                                </p>
                              )}
                              {serviceDuration && (
                                <p className="text-sm text-[#DDDDDD]">
                                  {serviceDuration}
                                </p>
                              )}
                            </button>
                          );
                        });
                      })()}
                    </div>
                  </div>

                  <div className="flex justify-between pt-4">
                    <Button
                      type="button"
                      onClick={handlePrevious}
                      variant="outlined"
                      size="lg"
                      className="border-gold border-opacity-30 text-white hover:bg-gold hover:text-black">
                      {t("booking.back")}
                    </Button>
                    <Button
                      type="button"
                      onClick={handleNext}
                      disabled={
                        !formData.service_ids ||
                        formData.service_ids.length === 0
                      }
                      size="lg"
                      className="bg-gold hover:bg-gold-dark text-black font-semibold">
                      {t("booking.next")}
                    </Button>
                  </div>
                </div>
              )}

              {/* Step 3: Personal Details */}
              {currentStep === 3 && (
                <form onSubmit={handleFormSubmit} className="space-y-6">
                  <h2 className="text-xl sm:text-2xl font-bold text-white mb-4">{t("booking.personalDetails")}</h2>

                  {/* Summary */}
                  <div className="bg-[#222222] border border-gold border-opacity-20 rounded-lg p-4 mb-4">
                    <p className="text-sm text-[#DDDDDD] mb-2">{t("booking.summaryTitle")}</p>
                    {selectedBarber && (
                      <p className="text-sm text-white mb-1">
                        <span className="font-semibold">{t("booking.summaryBarber")}</span>{" "}
                        {selectedBarber.name || selectedBarber.fullName}
                      </p>
                    )}
                    <p className="text-sm text-white mb-1">
                      <span className="font-semibold">{t("booking.summaryDate")}</span>{" "}
                      {formatDateDisplay(formData.date || today)}{" "}
                      {formData.time}
                    </p>
                    {formData.service_ids && formData.service_ids.length > 0 && (
                      <div className="text-sm text-white">
                        <span className="font-semibold">{t("booking.summaryServices")}</span>
                        <ul className="list-disc list-inside mt-1 ml-2">
                          {formData.service_ids.map((serviceId) => {
                            const service = services.find(
                              (s) => String(s.id || s._id) === serviceId
                            );
                            return (
                              <li key={serviceId}>
                                {service?.name || service?.title || "N/A"}
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    )}
                  </div>

                  {/* First Name Input */}
                  <Input
                    type="text"
                    name="first_name"
                    value={formData.first_name}
                    onChange={(e) => handleInputChange("first_name", e.target.value)}
                    label={t("booking.firstNameLabel")}
                    placeholder={t("booking.firstNamePlaceholder")}
                    required
                    size="lg"
                    disabled={isSubmitting}
                  />

                  {/* Last Name Input */}
                  <Input
                    type="text"
                    name="last_name"
                    value={formData.last_name}
                    onChange={(e) => handleInputChange("last_name", e.target.value)}
                    label={t("booking.lastNameLabel")}
                    placeholder={t("booking.lastNamePlaceholder")}
                    required
                    size="lg"
                    disabled={isSubmitting}
                  />

                  {/* Phone Input */}
                  <Input
                    type="tel"
                    name="phone"
                    value={formData.phone}
                    onChange={(e) => handleInputChange("phone", e.target.value)}
                    label={t("booking.phoneLabel")}
                    placeholder={t("booking.phonePlaceholder")}
                    required
                    size="lg"
                    disabled={isSubmitting}
                  />

                  <div className="flex justify-between pt-4">
                    <Button
                      type="button"
                      onClick={handlePrevious}
                      variant="outlined"
                      size="lg"
                      className="border-gray-300 text-gray-700 hover:bg-gray-50"
                      disabled={isSubmitting}>{t("booking.back")}</Button>
                    <Button
                      type="submit"
                      disabled={
                        isSubmitting ||
                        !formData.first_name ||
                        !formData.last_name ||
                        !formData.phone
                      }
                      size="lg"
                      className="bg-gold hover:bg-gold-dark text-black font-semibold"
                      loading={isSubmitting}>
                      {isSubmitting ? t("booking.submitting") : t("booking.submit")}
                    </Button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>
      <Footer />
      <Analytics />
    </div>
  );
}

export default Booking;

