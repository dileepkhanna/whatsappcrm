/**
 * Chatbot API Service Usage Examples
 * 
 * This file demonstrates how to use the chatbot API service
 * for managing flows and chatbot instances.
 */

import { chatbotAPI } from './chatbot.service';
import { FlowSource, ChatbotOrigin } from '../types/flow.types';

// ============================================================================
// Example 1: Create a new flow
// ============================================================================

export const createNewFlow = async () => {
  try {
    const response = await chatbotAPI.createFlow({
      name: 'Welcome Flow',
      flow_id: 'flow_123456',
      source: 'wa_chatbot',
      data: {
        nodes: [
          {
            id: '1',
            type: 'text',
            position: { x: 0, y: 0 },
            data: {
              label: 'Welcome Message',
              content: {
                type: 'text',
                text: 'Hello! Welcome to our service.',
                moveToNextNode: true,
              },
            },
          },
          {
            id: '2',
            type: 'question',
            position: { x: 0, y: 100 },
            data: {
              label: 'Ask Name',
              content: {
                type: 'question',
                text: 'What is your name?',
                variableName: 'userName',
                validation: {
                  type: 'text',
                  errorMessage: 'Please enter a valid name',
                },
              },
            },
          },
        ],
        edges: [
          {
            id: 'e1-2',
            source: '1',
            target: '2',
          },
        ],
      },
    });

    if (response.data.success) {
      console.log('Flow created successfully!');
    }
  } catch (error) {
    console.error('Failed to create flow:', error);
  }
};

// ============================================================================
// Example 2: Get all flows
// ============================================================================

export const fetchAllFlows = async () => {
  try {
    const response = await chatbotAPI.getFlows('all');
    
    if (response.data.success) {
      const flows = response.data.data;
      console.log(`Found ${flows.length} flows`);
      
      flows.forEach((flow) => {
        console.log(`- ${flow.name} (${flow.source})`);
      });
    }
  } catch (error) {
    console.error('Failed to fetch flows:', error);
  }
};

// ============================================================================
// Example 3: Get flows by type
// ============================================================================

export const fetchWhatsAppFlows = async () => {
  try {
    const response = await chatbotAPI.getFlows('wa_chatbot');
    
    if (response.data.success) {
      const flows = response.data.data;
      console.log(`Found ${flows.length} WhatsApp flows`);
      return flows;
    }
  } catch (error) {
    console.error('Failed to fetch WhatsApp flows:', error);
  }
};

// ============================================================================
// Example 4: Update a flow
// ============================================================================

export const updateExistingFlow = async (flowId: string) => {
  try {
    const response = await chatbotAPI.updateFlow(flowId, {
      name: 'Updated Welcome Flow',
      data: {
        nodes: [
          {
            id: '1',
            type: 'text',
            position: { x: 0, y: 0 },
            data: {
              label: 'Welcome Message',
              content: {
                type: 'text',
                text: 'Hello! Welcome to our updated service.',
                moveToNextNode: true,
              },
            },
          },
        ],
        edges: [],
      },
    });

    if (response.data.success) {
      console.log('Flow updated successfully!');
    }
  } catch (error) {
    console.error('Failed to update flow:', error);
  }
};

// ============================================================================
// Example 5: Create a chatbot instance
// ============================================================================

export const createChatbotInstance = async () => {
  try {
    // First, get available origins
    const originsResponse = await chatbotAPI.getOrigins();
    const origins = originsResponse.data.data;
    
    // Select META origin (or any available origin)
    const metaOrigin = origins.find(o => o.code === 'META');
    
    if (!metaOrigin) {
      console.error('No META origin available');
      return;
    }

    // Create chatbot instance
    const response = await chatbotAPI.createChatbot({
      title: 'Welcome Bot',
      origin: metaOrigin,
      flow: {
        id: '123',
        flow_id: 'flow_123456',
      },
    });

    if (response.data.success) {
      console.log('Chatbot created successfully!');
    }
  } catch (error) {
    console.error('Failed to create chatbot:', error);
  }
};

// ============================================================================
// Example 6: Get all chatbots
// ============================================================================

export const fetchChatbots = async (source?: FlowSource) => {
  try {
    const response = await chatbotAPI.getChatbots(source);
    
    if (response.data.success) {
      const chatbots = response.data.data;
      console.log(`Found ${chatbots.length} chatbots`);
      
      chatbots.forEach((bot) => {
        console.log(`- ${bot.title} (${bot.active ? 'Active' : 'Inactive'})`);
      });
      
      return chatbots;
    }
  } catch (error) {
    console.error('Failed to fetch chatbots:', error);
  }
};

// ============================================================================
// Example 7: Toggle chatbot status
// ============================================================================

export const toggleChatbotStatus = async (chatbotId: number, active: boolean) => {
  try {
    const response = await chatbotAPI.updateChatbotStatus(chatbotId, active);
    
    if (response.data.success) {
      console.log(`Chatbot ${active ? 'activated' : 'deactivated'} successfully!`);
    }
  } catch (error) {
    console.error('Failed to update chatbot status:', error);
  }
};

// ============================================================================
// Example 8: Get flow sessions
// ============================================================================

export const fetchFlowSessions = async (flowId: string) => {
  try {
    const response = await chatbotAPI.getFlowSessions(flowId);
    
    if (response.data.success) {
      const sessions = response.data.data;
      console.log(`Found ${sessions.length} active sessions`);
      
      sessions.forEach((session) => {
        console.log(`- ${session.sender_mobile} - Current node: ${session.data?.currentNode}`);
      });
      
      return sessions;
    }
  } catch (error) {
    console.error('Failed to fetch flow sessions:', error);
  }
};

// ============================================================================
// Example 9: Manage chat sessions
// ============================================================================

export const disableAutoReply = async (sessionId: number) => {
  try {
    const response = await chatbotAPI.disableChat(sessionId);
    
    if (response.data.success) {
      console.log('Auto-reply disabled for this contact');
    }
  } catch (error) {
    console.error('Failed to disable chat:', error);
  }
};

export const enableAutoReply = async (sessionId: number) => {
  try {
    const response = await chatbotAPI.enableChat(sessionId);
    
    if (response.data.success) {
      console.log('Auto-reply enabled for this contact');
    }
  } catch (error) {
    console.error('Failed to enable chat:', error);
  }
};

// ============================================================================
// Example 10: Test API request (for API nodes)
// ============================================================================

export const testApiNode = async () => {
  try {
    const response = await chatbotAPI.makeApiRequest({
      url: 'https://api.example.com/data',
      type: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer token123',
      },
      body: {
        name: 'John Doe',
        email: 'john@example.com',
      },
    });

    console.log('API test result:', response.data);
  } catch (error) {
    console.error('API test failed:', error);
  }
};

// ============================================================================
// Example 11: Delete multiple sessions
// ============================================================================

export const cleanupSessions = async (sessionIds: number[]) => {
  try {
    const response = await chatbotAPI.deleteMultipleSessions(sessionIds);
    
    if (response.data.success) {
      console.log(`Deleted ${sessionIds.length} sessions successfully!`);
    }
  } catch (error) {
    console.error('Failed to delete sessions:', error);
  }
};

// ============================================================================
// Example 12: Get available origins
// ============================================================================

export const fetchAvailableOrigins = async () => {
  try {
    const response = await chatbotAPI.getOrigins();
    
    if (response.data.success) {
      const origins = response.data.data;
      
      console.log('Available origins:');
      origins.forEach((origin) => {
        console.log(`- ${origin.title} (${origin.code})`);
      });
      
      return origins;
    }
  } catch (error) {
    console.error('Failed to fetch origins:', error);
  }
};

// ============================================================================
// Example 13: Generate flow with AI
// ============================================================================

export const generateFlowWithAI = async () => {
  try {
    const response = await chatbotAPI.generateFlow({
      instruction: 'Create a customer support flow that asks for name, email, and issue description',
      provider: { id: 'openai' },
      model: { id: 'gpt-4o' },
      apiKey: 'your-api-key-here',
      nodeSchemas: [], // Pass your node schemas here
      mode: 'create',
    });

    if (response.data.success) {
      console.log('Flow generated successfully!');
      const generatedFlow = response.data.data;
      console.log('Nodes:', generatedFlow.nodes.length);
      console.log('Edges:', generatedFlow.edges.length);
      return generatedFlow;
    }
  } catch (error) {
    console.error('Failed to generate flow:', error);
  }
};

// ============================================================================
// React Component Example: Using the API in a component
// ============================================================================

/**
 * Example React component that fetches and displays flows
 */
/*
import React, { useEffect, useState } from 'react';
import { chatbotAPI } from './api/chatbot.service';
import { ChatbotFlow } from './types/flow.types';

const FlowList: React.FC = () => {
  const [flows, setFlows] = useState<ChatbotFlow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadFlows();
  }, []);

  const loadFlows = async () => {
    try {
      const response = await chatbotAPI.getFlows('all');
      if (response.data.success) {
        setFlows(response.data.data);
      }
    } catch (error) {
      console.error('Failed to load flows:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteFlow = async (id: number) => {
    try {
      const response = await chatbotAPI.deleteFlow(id);
      if (response.data.success) {
        // Reload flows
        loadFlows();
      }
    } catch (error) {
      console.error('Failed to delete flow:', error);
    }
  };

  if (loading) {
    return <div>Loading...</div>;
  }

  return (
    <div>
      <h2>Chatbot Flows</h2>
      <ul>
        {flows.map((flow) => (
          <li key={flow.id}>
            {flow.name} - {flow.source}
            <button onClick={() => handleDeleteFlow(flow.id)}>Delete</button>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default FlowList;
*/
