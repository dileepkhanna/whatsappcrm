import { useState, useEffect } from 'react';
import { Box, useMediaQuery, useTheme, Drawer, IconButton } from '@mui/material';
import { ArrowBack as BackIcon } from '@mui/icons-material';
import ConversationList from './components/ConversationList';
import ChatWindow from './components/ChatWindow';
import ContactInfo from './components/ContactInfo';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { inboxAPI } from '../../api/inbox.service';
import { socketService } from '../../services/socket.service';

const LIST_WIDTH = 360;
const INFO_WIDTH = 340;

const Inbox = () => {
  const [selectedChatId, setSelectedChatId] = useState<string | null>(null);
  const [showContactInfo, setShowContactInfo] = useState(false);
  // Mobile: which panel is shown — 'list' | 'chat' | 'info'
  const [mobilePanel, setMobilePanel] = useState<'list' | 'chat' | 'info'>('list');

  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const qc = useQueryClient();

  // Fetch conversations (also used by child components via cache)
  const { data: chats, isLoading } = useQuery({
    queryKey: ['chats'],
    queryFn: inboxAPI.getChats,
    refetchInterval: 5000,
  });

  const chatList = chats?.data?.data || [];

  // Socket real-time updates
  useEffect(() => {
    const socket = socketService.connect();
    if (!socket) return;

    const handler = async () => {
      await qc.refetchQueries({ queryKey: ['chats'] });
    };
    socketService.onChatUpdate(handler);
    return () => socketService.offChatUpdate(handler);
  }, [qc]);

  const handleSelectChat = (chatId: string) => {
    setSelectedChatId(chatId);
    setShowContactInfo(false);
    if (isMobile) setMobilePanel('chat');
  };

  const handleToggleInfo = () => {
    setShowContactInfo(v => !v);
    if (isMobile) setMobilePanel(prev => prev === 'info' ? 'chat' : 'info');
  };

  const handleCloseInfo = () => {
    setShowContactInfo(false);
    if (isMobile) setMobilePanel('chat');
  };

  const handleBackToList = () => {
    setMobilePanel('list');
    setSelectedChatId(null);
    setShowContactInfo(false);
  };

  // ── Desktop layout ──────────────────────────────────────────────────────────
  if (!isMobile) {
    return (
      <Box sx={{ height: '100%', display: 'flex', bgcolor: isDark ? '#111b21' : '#f0f2f5', overflow: 'hidden' }}>
        {/* Conversation list */}
        <Box sx={{
          width: LIST_WIDTH, minWidth: LIST_WIDTH, flexShrink: 0,
          borderRight: '1px solid', borderRightColor: 'divider', bgcolor: 'background.paper',
          display: 'flex', flexDirection: 'column', overflow: 'hidden',
        }}>
          <ConversationList
            chats={chatList}
            selectedChatId={selectedChatId}
            onSelectChat={handleSelectChat}
            isLoading={isLoading}
          />
        </Box>

        {/* Chat window */}
        <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', minWidth: 0 }}>
          <ChatWindow
            chatId={selectedChatId}
            onToggleContactInfo={handleToggleInfo}
            showContactInfo={showContactInfo}
          />
        </Box>

        {/* Contact info panel */}
        {showContactInfo && selectedChatId && (
          <Box sx={{
            width: INFO_WIDTH, minWidth: INFO_WIDTH, flexShrink: 0,
            borderLeft: '1px solid', borderLeftColor: 'divider', bgcolor: 'background.paper',
            display: 'flex', flexDirection: 'column', overflow: 'hidden',
          }}>
            <ContactInfo chatId={selectedChatId} onClose={handleCloseInfo} />
          </Box>
        )}
      </Box>
    );
  }

  // ── Mobile layout ───────────────────────────────────────────────────────────
  return (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column', bgcolor: isDark ? '#111b21' : '#f0f2f5', overflow: 'hidden', position: 'relative' }}>
      {/* List panel */}
      <Box sx={{
        position: 'absolute', inset: 0,
        display: mobilePanel === 'list' ? 'flex' : 'none',
        flexDirection: 'column', bgcolor: 'background.paper',
      }}>
        <ConversationList
          chats={chatList}
          selectedChatId={selectedChatId}
          onSelectChat={handleSelectChat}
          isLoading={isLoading}
        />
      </Box>

      {/* Chat panel */}
      <Box sx={{
        position: 'absolute', inset: 0,
        display: mobilePanel === 'chat' ? 'flex' : 'none',
        flexDirection: 'column',
      }}>
        {/* Mobile back button injected into header */}
        <Box sx={{ position: 'relative', flex: 1, display: 'flex', flexDirection: 'column' }}>
          {/* Back button overlay */}
          <Box sx={{ position: 'absolute', top: 8, left: 4, zIndex: 10 }}>
            <IconButton size="small" onClick={handleBackToList} sx={{ color: 'text.secondary' }}>
              <BackIcon />
            </IconButton>
          </Box>
          <ChatWindow
            chatId={selectedChatId}
            onToggleContactInfo={handleToggleInfo}
            showContactInfo={false}
          />
        </Box>
      </Box>

      {/* Info panel (slides in from right on mobile) */}
      <Drawer
        anchor="right"
        open={mobilePanel === 'info' && !!selectedChatId}
        onClose={handleCloseInfo}
        PaperProps={{ sx: { width: '100%', maxWidth: 360 } }}
      >
        {selectedChatId && <ContactInfo chatId={selectedChatId} onClose={handleCloseInfo} />}
      </Drawer>
    </Box>
  );
};

export default Inbox;
