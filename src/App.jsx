import { BrowserRouter, Routes, Route } from "react-router-dom";
import InputPage from "./pages/InputPage";
import FeedbackAnalysis from "./pages/FeedbackAnalysis";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<InputPage />} />
        <Route path="/analysis" element={<FeedbackAnalysis />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;