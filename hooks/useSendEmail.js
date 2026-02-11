import { useState } from "react";

const useSendEmail = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const sendEmail = async (toEmail, subject, message) => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch("https://connecta.uk/send_email.php", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: toEmail,
          subject: subject,
          message: message,
        }),
      });

      const result = await response.json();

      setLoading(false);

      if (result.status === "success") {
        console.log("Email sent successfully:", result.message);
        return true;
      } else {
        console.error("Failed to send email:", result.message);
        setError(result.message || "Failed to send email");
        return false;
      }
    } catch (err) {
      console.error("Network error occurred while sending email.", err);
      setError("Network error occurred while sending email.");
      setLoading(false);
      return false;
    }
  };

  return { loading, error, sendEmail };
};

export default useSendEmail;
