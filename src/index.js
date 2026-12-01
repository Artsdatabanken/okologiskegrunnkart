import { ThemeProvider, createTheme } from "@mui/material";
import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import * as Sentry from "@sentry/browser";
import { BrowserRouter } from "react-router-dom";
import SettingsContainer from "./SettingsContainer";
import AuthenticationContextProvider from "./AuthenticationContextProvider";
import "./style/style.css";

true &&
  Sentry.init({
    dsn: "https://c493d02267634ba4bc387feaddbeb083@sentry.io/1302262",
    maxBreadcrumbs: 50,
    debug: true
  });

class RootBoundary extends React.Component {
  state = { error: null };

  componentDidCatch(error, errorInfo) {
    this.setState({ error });
    Sentry.configureScope(scope => {
      Object.keys(errorInfo).forEach(key => {
        scope.setExtra(key, errorInfo[key]);
      });
    });
    Sentry.captureException(error);
  }

  render() {
    if (this.state.error) {
      //render fallback UI
      return (
        <a href="./" onClick={() => Sentry.showReportDialog()}>
          Report feedback
        </a>
      );
    } else {
      return this.props.children;
    }
  }
}

const theme = createTheme({
  palette: {
    primary: { main: "#888" },
    secondary: { main: "#2a2" }
  },
  status: {
    danger: "orange"
  }
});
const root = createRoot(document.getElementById("root"));
root.render(
  <BrowserRouter basename={process.env.PUBLIC_URL}>
    <RootBoundary>
      <SettingsContainer>
        <AuthenticationContextProvider>
          <ThemeProvider theme={theme}>
            <App />
          </ThemeProvider>
        </AuthenticationContextProvider>
      </SettingsContainer>
    </RootBoundary>
  </BrowserRouter>
);
