const { defineConfig } = require("cypress");

module.exports = defineConfig({
  viewportHeight: 970,
  viewportWidth: 1920,
  requestTimeout: 10000,
  expose: {
    baseurl: "http://localhost:3000",
    baseapi: "https://artsdatabanken.no",
  },
  e2e: {
    testIsolation: false,
    specPattern: "cypress/integration/**/*.{js,jsx,ts,tsx}",
    setupNodeEvents(on, config) {
      // implement node event listeners here
    },
  },
});
