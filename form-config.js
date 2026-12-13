// Filled in from the ONE Google Form (forms/make_yesly_forms.gs v4): answering + closing, outreach, or both.
// Empty action = the form shows "Sign-ups open in a few days" and sends nothing.
window.YESLY_FORM = {
  action: "",
  fields: { name: "", business: "", email: "", sell: "", consent: "", phone: "", callOk: "", want: "" },
  want: { answering: "Answering and closing my calls", outreach: "Outreach and cold calling (launching soon)", both: "Both" },
  pages: { answering: "0,1", outreach: "0,2", both: "0,1,2" }
};
