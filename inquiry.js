/* Preserve the visitor's message while including the selected inquiry topic. */
(function () {
  "use strict";
  function buildInquiryMessage(topic, message) {
    return "Topic: " + topic + "\n\n" + message;
  }
  if (typeof module !== "undefined" && module.exports) {
    module.exports = { buildInquiryMessage };
    return;
  }
  document.querySelectorAll("form.inquiry").forEach(function (form) {
    var status = form.querySelector("[role=status]");
    form.addEventListener("submit", function (event) {
      if (form.elements.website && form.elements.website.value) {
        event.preventDefault();
        return;
      }
      if (!form.checkValidity()) return;
      if (status) status.textContent = "Submitting your inquiry. Please check the next page for confirmation. If it does not confirm acceptance, call 929-627-3221.";
    });
    form.addEventListener("formdata", function (event) {
      var data = event.formData;
      data.set("message", buildInquiryMessage(String(data.get("topic") || "General inquiry"), String(data.get("message") || "")));
    });
  });
}());
