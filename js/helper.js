// ===== helper.js =====

// Email validation
const isValidEmail = (email) => {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
};

// Phone validation
const isValidPhone = (phone) => {
  return /^[0-9+\-\s()]+$/.test(phone) && phone.replace(/[^0-9]/g, '').length >= 9;
};

// Validation of name
const isValidName = (name) => {
  return /^[a-zA-ZčćžšđČĆŽŠĐ\s]+$/.test(name);
};

// Check if data is in the past
const isDateInPast = (dateString) => {
  return new Date(dateString) < new Date();
};

// Debounce function
const debounce = (func, wait) => {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
};

// Throttle function
const throttle = (func, limit) => {
  let inThrottle;
  return function(...args) {
    if (!inThrottle) {
      func.apply(this, args);
      inThrottle = true;
      setTimeout(() => inThrottle = false, limit);
    }
  };
};

// Export functions
export {
  isValidEmail,
  isValidPhone,
  isValidName,
  isDateInPast,
  debounce,
  throttle
};
