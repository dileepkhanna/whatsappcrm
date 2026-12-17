// This component now redirects to the WAChatbotList (Flow List)
// The actual flow builder is in FlowBuilder.tsx
import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import WAChatbotList from './WAChatbotList';

const Chatbot = () => {
  // Render the flow list directly
  return <WAChatbotList />;
};

export default Chatbot;
