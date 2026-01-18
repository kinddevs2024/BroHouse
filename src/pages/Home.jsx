import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  MapPinIcon,
  PhoneIcon,
  PaperAirplaneIcon,
  AtSymbolIcon,
  ChevronDownIcon,
} from "@heroicons/react/24/outline";
import { Button } from "@material-tailwind/react";
import { motion } from "framer-motion";
import { servicesData, whyChooseUs, contactInfo } from "../data";
import { imagePool } from "../data/images";
import { API_ENDPOINTS, SERVICES_BASE_URL, BOOKINGS_BASE_URL } from "../data/api";
import { fetchWithTimeout } from "../utils/api";
import { useLanguage } from "../context/LanguageContext";
import { getTranslation, translations } from "../data/translations";
import ServiceCard from "../components/ServiceCard";
import ContactForm from "../components/ContactForm";
import RegisterModal from "../components/RegisterModal";
import Footer from "../components/Footer";
import { Analytics } from "@vercel/analytics/react";
import ImageLightbox from "../components/ImageLightbox";

function Home() {
  const navigate = useNavigate();
  const { language } = useLanguage();
  const [registerModalOpen, setRegisterModalOpen] = useState(false);
  const [services, setServices] = useState([]);
  const [loadingServices, setLoadingServices] = useState(true);
  const [comments, setComments] = useState([]);
  const [loadingComments, setLoadingComments] = useState(true);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);
  const [lightboxImages, setLightboxImages] = useState([]);
  
  // Get translated whyChooseUs
  const translatedWhyChooseUs = translations[language]?.whyChooseUs || whyChooseUs;

  // Fetch comments from API
  useEffect(() => {
    const fetchComments = async () => {
      try {
        setLoadingComments(true);
        const response = await fetchWithTimeout(
          `${BOOKINGS_BASE_URL}${API_ENDPOINTS.comments}`,
          {
            method: "GET",
            headers: {
              Accept: "*/*",
              "Content-Type": "application/json",
            },
            mode: "cors",
          },
          5000
        );

        if (response.ok) {
          const data = await response.json();
          // Transform API response to match display format
          const transformedComments = Array.isArray(data)
            ? data
                .filter((item) => item.comment && item.comment.trim() !== "")
                .map((item) => ({
                  name: item.client_name || item.client?.name || item.name || "Клиент",
                  text: item.comment || item.message || "",
                  id: item.id || item._id,
                }))
                .slice(0, 6) // Limit to 6 comments
            : [];
          setComments(transformedComments);
        }
      } catch (err) {
        console.error("Error fetching comments:", err);
        // Fallback to empty array on error
        setComments([]);
      } finally {
        setLoadingComments(false);
      }
    };

    fetchComments();
  }, []);

  // Fetch services from API
  useEffect(() => {
    const fetchServices = async () => {
      try {
        setLoadingServices(true);
        console.log(
          "Fetching services from:",
          `${SERVICES_BASE_URL}${API_ENDPOINTS.services}`
        );

        const response = await fetchWithTimeout(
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
        );

        console.log(
          "Services response status:",
          response.status,
          response.statusText
        );

        if (!response.ok) {
          const errorText = await response.text();
          console.error("Services fetch error:", errorText);
          throw new Error(
            `Failed to fetch services: ${response.status} ${response.statusText}`
          );
        }

        const data = await response.json();
        console.log("Services data received:", data);
        // Handle both array response and object with data property
        let servicesList = Array.isArray(data)
          ? data
          : data.data || data.services || [];

        // Debug: Log first service to see what fields are available
        if (servicesList.length > 0) {
          console.log("First service from API:", servicesList[0]);
          console.log("Image URL fields:", {
            image_url: servicesList[0].image_url,
            imageUrl: servicesList[0].imageUrl,
            image: servicesList[0].image
          });
        }

        // Map API response to expected format with icon mapping
        const mappedServices = (servicesList || []).map((service, index) => {
          // Map service name to icon type (handles both English and Uzbek)
          const getIconType = (name) => {
            const nameLower = (name || "").toLowerCase();
            // English keywords
            if (
              nameLower.includes("haircut") ||
              nameLower.includes("hair cut") ||
              nameLower.includes("hair") ||
              nameLower.includes("soch")
            ) {
              return "scissors";
            } else if (
              nameLower.includes("beard") ||
              nameLower.includes("soqol") ||
              nameLower.includes("facial") ||
              nameLower.includes("yuz")
            ) {
              return "beard";
            } else if (
              nameLower.includes("shave") ||
              nameLower.includes("razor") ||
              nameLower.includes("qirqish")
            ) {
              return "razor";
            } else if (
              nameLower.includes("kid") ||
              nameLower.includes("child") ||
              nameLower.includes("bola")
            ) {
              return "kid";
            }
            return "scissors"; // default
          };

          // Format price for display
          const formatPrice = (price) => {
            if (!price) return "N/A";
            const numPrice = parseFloat(price);
            if (isNaN(numPrice)) return price;
            // Format as currency (UZS)
            return new Intl.NumberFormat("uz-UZ", {
              style: "currency",
              currency: "UZS",
              minimumFractionDigits: 0,
              maximumFractionDigits: 0,
            }).format(numPrice);
          };

          // Get image URL - check multiple possible field names and handle relative URLs
          let imageUrl = service.image_url || service.imageUrl || service.image || null;
          
          // If image URL is relative, make it absolute using the API base URL
          if (imageUrl && !imageUrl.startsWith('http') && !imageUrl.startsWith('//') && !imageUrl.startsWith('/')) {
            imageUrl = `${SERVICES_BASE_URL}${imageUrl.startsWith('/') ? '' : '/'}${imageUrl}`;
          } else if (imageUrl && imageUrl.startsWith('/') && !imageUrl.startsWith('//')) {
            // If it starts with /, prepend the base URL
            imageUrl = `${SERVICES_BASE_URL}${imageUrl}`;
          }

          return {
            id: service.id || service._id || index + 1,
            name: service.name || service.title || "Service",
            icon: service.icon || getIconType(service.name || service.title),
            image_url: imageUrl,
            description:
              service.description ||
              service.desc ||
              service.about ||
              `${
                service.duration
                  ? `${service.duration} min`
                  : "Professional service"
              }`,
            price: service.price ? formatPrice(service.price) : null,
            duration: service.duration || null,
            originalPrice: service.price || null,
          };
        });

        setServices(mappedServices.length > 0 ? mappedServices : servicesData);
      } catch (err) {
        console.error("Error fetching services:", err);
        console.error("Error details:", {
          message: err.message,
          stack: err.stack,
          name: err.name,
        });
        // Use fallback servicesData if API fails
        setServices(servicesData);
      } finally {
        setLoadingServices(false);
      }
    };

    fetchServices();
  }, []);

  // Use API services if available, otherwise fallback to static data
  const displayServices = services.length > 0 ? services : servicesData;
  const homeServices = displayServices.slice(0, 4);

  // Use services from API for pricing (convert to pricing format)
  const homePricing = displayServices.slice(0, 8).map((service) => ({
    id: service.id,
    name: service.name,
    price:
      service.price ||
      (service.originalPrice
        ? `${parseFloat(service.originalPrice).toLocaleString("uz-UZ")} UZS`
        : "N/A"),
  }));

  const handleRegisterModal = () => {
    setRegisterModalOpen(!registerModalOpen);
  };

  const handleImageClick = (index, images) => {
    setLightboxImages(images);
    setLightboxIndex(index);
    setLightboxOpen(true);
  };

  const handleCloseLightbox = () => {
    setLightboxOpen(false);
  };

  const phoneHref = `tel:${contactInfo.phone.replace(/[^0-9+]/g, "")}`;
  const contactLinkHref = `https://${contactInfo.email}`;
  const contactLinkText = `Telegram: ${contactInfo.email}`;
  const pricingItems =
    getTranslation(language, "home.pricingItems") || [
      { name: "Laser Method", price: "400,000 UZS" },
    ];
  const isSinglePricing = pricingItems.length === 1;

  return (
    <div>
      <Analytics />
      {/* Hero Section - Full Page */}
      <section className="w-full h-screen relative overflow-hidden bg-black pb-8 sm:pb-12 md:pb-16 lg:pb-20">
        {/* Content Container */}
        <div className="relative z-10 h-full max-w-[1440px] mx-auto px-4 sm:px-6 md:px-8 lg:px-12 xl:px-[126px] flex flex-col lg:flex-row items-center justify-center lg:justify-between pt-20 sm:pt-[104px] md:pt-[124px] lg:pt-0 gap-4 sm:gap-6 md:gap-8 lg:gap-12">
          {/* Video - First on Mobile, Right on Desktop */}
          <div
            className="flex-1 w-full lg:w-auto lg:max-w-[680px] flex items-center justify-center order-1 lg:order-2 mt-[30px] lg:mt-0 mb-4 sm:mb-6 md:mb-8 lg:mb-0"
            data-aos="fade-up">
            <div className="relative w-full h-[300px] xs:h-[400px] sm:h-[450px] md:h-[500px] lg:h-[700px] xl:h-[800px] 2xl:h-[850px]">
              {/* Outer gold border frame with padding */}
              <div className="relative w-full h-full p-2 sm:p-3 md:p-4 lg:p-5">
                <div className="relative w-full h-full border-2 sm:border-[3px] md:border-4 border-gold rounded-2xl sm:rounded-3xl lg:rounded-[35px] overflow-hidden gold-glow">
                  {/* Inner decorative border */}
                  <div className="absolute inset-[2px] sm:inset-[3px] md:inset-[4px] border border-gold border-opacity-40 rounded-2xl sm:rounded-3xl lg:rounded-[35px] pointer-events-none z-10"></div>
                  {/* Hero video */}
                  <video
                    autoPlay
                    loop
                    muted
                    playsInline
                    className="w-full h-full object-cover"
                  >
                    <source src="/start_video.mp4" type="video/mp4" />
                  </video>
                  {/* Subtle gradient overlay for depth */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-black/10 pointer-events-none"></div>
                </div>
              </div>
            </div>
          </div>

          {/* Content - Second on Mobile, Left on Desktop */}
          <div
            className="flex-1 flex flex-col justify-center lg:justify-start lg:pt-[100px] z-10 w-full lg:w-auto order-2 lg:order-1 text-center md:text-left"
            data-aos="fade-up">
            <div className="text-xs sm:text-sm font-semibold text-gold mb-3 sm:mb-4 tracking-wider uppercase">
              {getTranslation(language, "home.welcomeTitleLine1")}
            </div>
            <h1 className="text-2xl xs:text-3xl sm:text-4xl md:text-5xl lg:text-6xl xl:text-7xl font-bold text-white mb-2 sm:mb-3 md:mb-4 leading-tight">
              {contactInfo.tagline}
            </h1>
            <div className="space-y-2 sm:space-y-3 md:space-y-4 mb-6 sm:mb-8 md:mb-10 flex flex-col items-center sm:items-center md:items-start">
              <div className="flex items-center gap-2 sm:gap-3 text-white text-sm sm:text-base md:text-lg">
                <MapPinIcon
                  className="w-5 h-5 sm:w-6 sm:h-6 flex-shrink-0 text-white"
                  aria-hidden="true"
                />
                <span className="break-words text-white">{contactInfo.address}</span>
              </div>
              <div className="flex items-center gap-2 sm:gap-3 text-white text-sm sm:text-base md:text-lg">
                <PhoneIcon
                  className="w-5 h-5 sm:w-6 sm:h-6 flex-shrink-0 text-white"
                  aria-hidden="true"
                />
                <a
                  href={phoneHref}
                  className="hover:text-gold transition-colors break-all text-white">
                  Phone: {contactInfo.phone}
                </a>
              </div>
              <div className="flex items-center gap-2 sm:gap-3 text-white text-sm sm:text-base md:text-lg">
                <PaperAirplaneIcon
                  className="w-5 h-5 sm:w-6 sm:h-6 flex-shrink-0 text-white"
                  aria-hidden="true"
                />
                <a
                  href={contactLinkHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-gold transition-colors break-all text-white">
                  {contactLinkText}
                </a>
              </div>
              <div className="flex items-center gap-2 sm:gap-3 text-white text-sm sm:text-base md:text-lg">
                <AtSymbolIcon
                  className="w-5 h-5 sm:w-6 sm:h-6 flex-shrink-0 text-white"
                  aria-hidden="true"
                />
                <a
                  href={contactInfo.instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-gold transition-colors break-all text-white">
                  Instagram: {contactInfo.instagramHandle || "xatna_markazi_n1"}
                </a>
              </div>
            </div>
          <div className="flex justify-center sm:justify-center md:justify-start">
              <Button
                size="lg"
                onClick={() => navigate("/booking")}
                className="w-full sm:w-auto px-5 sm:px-6 md:px-8 py-2.5 sm:py-3 md:py-4 bg-gold text-black rounded-xl sm:rounded-2xl font-semibold text-sm sm:text-base hover:bg-gold-dark transition-colors"
                aria-label="Book an appointment online">
                {getTranslation(language, "home.ctaBooking")}
              </Button>
            </div>
          </div>
        </div>
        <div className="absolute bottom-5 sm:bottom-6 left-1/2 -translate-x-1/2 z-10 flex flex-col items-center text-gold">
          <ChevronDownIcon className="w-7 h-7 animate-bounce" aria-hidden="true" />
        </div>
        </section>

        {/* Welcome Section */}
        <section
          className="w-full bg-black py-8 sm:py-10 md:py-12 lg:py-20"
          data-aos="fade-up">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 md:px-8 lg:px-12 xl:px-[127px] grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-8 md:gap-12 items-center">
            <div className="relative order-2 lg:order-1" data-aos="fade-up">
              <div className="w-full h-[300px] xs:h-[350px] sm:h-[400px] md:h-[450px] lg:h-[500px] rounded-2xl sm:rounded-3xl relative overflow-hidden">
                <img
                  src="/start1.jpg"
                  alt="Xatna Markazi building"
                  className="w-full h-full object-cover object-top"
                  loading="lazy"
                />
                <div className="absolute -top-8 -left-8 sm:-top-10 sm:-left-10 w-32 h-32 sm:w-40 sm:h-40 bg-gold rounded-full opacity-20"></div>
                <div className="absolute -bottom-8 -right-8 sm:-bottom-10 sm:-right-10 w-24 h-24 sm:w-32 sm:h-32 bg-gold rounded-full opacity-20"></div>
              </div>
            </div>
            <div
              className="bg-[#49535A] border border-gold border-opacity-30 rounded-2xl sm:rounded-3xl p-5 sm:p-6 md:p-8 lg:p-12 order-1 lg:order-2"
              data-aos="fade-up">
              <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-white mb-3 sm:mb-4 md:mb-6">
                {getTranslation(language, "home.welcomeTitleLine1")}
                <br />
                {getTranslation(language, "home.welcomeTitleLine2")}
              </h2>
              <p className="text-[#DDDDDD] mb-4 sm:mb-6 md:mb-8 leading-relaxed text-sm sm:text-base">
                {getTranslation(language, "home.welcomeDescription")}
              </p>
              <Button
                size="lg"
                onClick={() => navigate("/booking")}
                className="w-full sm:w-auto px-5 sm:px-6 md:px-8 py-2.5 sm:py-3 md:py-4 bg-gold text-black rounded-xl sm:rounded-2xl font-semibold text-sm sm:text-base hover:bg-gold-dark transition-colors"
                aria-label="Book an appointment online">
                {getTranslation(language, "home.ctaBooking")}
              </Button>
            </div>
          </div>
        </section>

        {/* Free Consultation Section */}
        <section
          className="w-full bg-[#49535A] py-8 sm:py-10 md:py-12 lg:py-20"
          data-aos="fade-up">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 md:px-8 lg:px-12 xl:px-[127px] grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-8 md:gap-12 items-center">
            <div className="order-2 lg:order-1" data-aos="fade-up">
              <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-white mb-4 sm:mb-6 md:mb-8 leading-tight">
                {getTranslation(language, "home.consultTitleLine1")}
                <br />
                {getTranslation(language, "home.consultTitleLine2")}
              </h2>
              <Button
                size="lg"
                variant="outlined"
                onClick={() => navigate("/booking")}
                className="w-full sm:w-auto px-5 sm:px-6 md:px-8 py-2.5 sm:py-3 md:py-4 bg-transparent border-2 border-gold rounded-xl sm:rounded-2xl font-semibold text-sm sm:text-base text-white hover:bg-gold hover:text-black transition-colors"
                aria-label="Book an appointment online">
                {getTranslation(language, "home.ctaBooking")}
              </Button>
            </div>
            <div className="relative order-1 lg:order-2" data-aos="fade-up">
              <div className="w-full h-[300px] xs:h-[350px] sm:h-[400px] md:h-[450px] lg:h-[500px] rounded-2xl sm:rounded-3xl relative overflow-hidden">
                <img
                  src="/start.jpg"
                  alt="Xatna Markazi doctor"
                  className="w-full h-full object-cover object-top"
                  loading="lazy"
                />
                {/* Decorative shapes */}
                <div className="absolute -top-8 -left-8 sm:-top-10 sm:-left-10 w-32 h-32 sm:w-40 sm:h-40 bg-gold rounded-full opacity-20"></div>
                <div className="absolute -bottom-8 -right-8 sm:-bottom-10 sm:-right-10 w-24 h-24 sm:w-32 sm:h-32 bg-gold rounded-full opacity-20"></div>
              </div>
            </div>
          </div>
        </section>

        {/* Working Hours Section */}
        <section
          className="w-full bg-black py-8 sm:py-10 md:py-12 lg:py-20"
          data-aos="fade-up">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 md:px-8 lg:px-12 xl:px-[127px]">
            <h2 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-bold text-white text-center mb-6 sm:mb-8 md:mb-12">
              {getTranslation(language, "home.workingHours")}
            </h2>
            <div className="max-w-3xl mx-auto">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
                {contactInfo.workingHours.map((slot) => (
                  <div
                    key={slot.day}
                    className="bg-black/40 border border-gold border-opacity-30 rounded-2xl sm:rounded-3xl px-5 sm:px-6 md:px-8 py-5 sm:py-6 md:py-7 flex items-center justify-between">
                    <span className="text-white font-semibold text-base sm:text-lg">
                      {getTranslation(language, `workingHours.${slot.day}`)}
                    </span>
                    <span className="text-gold font-bold text-base sm:text-lg">
                      {slot.hours}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Pricing Section */}
        <section
          className="w-full bg-black py-8 sm:py-10 md:py-12 lg:py-20"
          data-aos="fade-up">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 md:px-8 lg:px-12 xl:px-[127px]">
            <h2 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-bold text-white text-center mb-6 sm:mb-8 md:mb-12">
              {getTranslation(language, "home.pricingTitle")}
            </h2>
            <div className="max-w-3xl mx-auto">
              <div
                className={
                  isSinglePricing
                    ? "flex justify-center"
                    : "grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6 md:gap-8"
                }>
                {pricingItems.map((item, i) => (
                  <div
                    key={item.name}
                    className={`bg-black/40 border border-gold border-opacity-30 rounded-2xl sm:rounded-3xl px-5 sm:px-6 md:px-8 py-5 sm:py-6 md:py-7 flex items-center justify-between w-full${
                      isSinglePricing ? " max-w-xl" : ""
                    }`}
                    data-aos="fade-up"
                    data-aos-delay={i * 100}>
                    <span className="text-white font-semibold text-lg sm:text-xl md:text-2xl">
                      {item.name}
                    </span>
                    <span className="text-gold font-bold text-lg sm:text-xl md:text-2xl">
                      {item.price}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* People Comments Section */}
        <section
          className="w-full bg-[#49535A] py-8 sm:py-10 md:py-12 lg:py-20"
          data-aos="fade-up">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 md:px-8 lg:px-12 xl:px-[127px]">
            <h2 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-bold text-white text-center mb-6 sm:mb-8 md:mb-12">
              {getTranslation(language, "home.commentsTitle")}
            </h2>
            {loadingComments ? (
              <div className="text-center py-8">
                <p className="text-white text-lg">
                  {getTranslation(language, "home.commentsLoading")}
                </p>
              </div>
            ) : comments.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6 md:gap-8">
                {comments.map((comment, i) => (
                  <motion.div
                    key={comment.id || i}
                    className="bg-[#222222] border border-gold border-opacity-30 rounded-2xl sm:rounded-3xl p-5 sm:p-6 md:p-8 relative"
                    data-aos="fade-up"
                    data-aos-delay={i * 200}
                    whileHover={{ y: -5 }}>
                    <svg
                      className="absolute top-4 sm:top-5 md:top-6 left-4 sm:left-5 md:left-6 w-6 h-6 sm:w-7 sm:h-7 md:w-8 md:h-8 text-gold"
                      viewBox="0 0 30 30"
                      fill="none"
                      aria-hidden="true">
                      <path
                        d="M6 20h8l-2-8H8c-1.1 0-2 .9-2 2v6zm12 0h8l-2-8h-4c-1.1 0-2 .9-2 2v6z"
                        fill="currentColor"
                      />
                    </svg>
                    <div className="flex items-center gap-3 sm:gap-4 mt-5 sm:mt-6 md:mt-8 mb-3 sm:mb-4">
                      <div className="w-10 h-10 sm:w-11 sm:h-11 md:w-12 md:h-12 bg-gold rounded-full flex-shrink-0"></div>
                      <h3 className="text-lg sm:text-xl font-bold text-white">
                        {comment.name}
                      </h3>
                    </div>
                    <p className="text-[#DDDDDD] text-sm sm:text-base">
                      {comment.text}
                    </p>
                  </motion.div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <p className="text-white text-lg opacity-70">
                  {getTranslation(language, "home.commentsEmpty")}
                </p>
              </div>
            )}
          </div>
        </section>
      <Footer />

      {/* Register Modal */}
      <RegisterModal
        open={registerModalOpen}
        handleOpen={handleRegisterModal}
      />
      <ImageLightbox
        images={lightboxImages}
        currentIndex={lightboxIndex}
        isOpen={lightboxOpen}
        onClose={handleCloseLightbox}
      />
    </div>
  );
}

export default Home;






