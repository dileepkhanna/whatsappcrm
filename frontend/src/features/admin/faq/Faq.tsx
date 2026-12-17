import { useState } from 'react';
import {
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  TextField,
  Typography,
  Alert,
  Paper,
  Accordion,
  AccordionSummary,
  AccordionDetails,
} from '@mui/material';
import {
  Add as AddIcon,
  Delete as DeleteIcon,
  Close as CloseIcon,
  Refresh as RefreshIcon,
  Quiz as FaqIcon,
  ExpandMore as ExpandMoreIcon,
  QuestionAnswer as NoFaqIcon,
} from '@mui/icons-material';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { adminAPI } from '../../../api/admin.service';
import PageLoader from '../../../components/common/PageLoader';
import toast from 'react-hot-toast';

interface FaqItem {
  id: number;
  question: string;
  answer: string;
}

const AdminFaq = () => {
  const queryClient = useQueryClient();
  const [formData, setFormData] = useState({ question: '', answer: '' });
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [faqToDelete, setFaqToDelete] = useState<FaqItem | null>(null);
  const [expanded, setExpanded] = useState<number | false>(false);

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['admin-faq'],
    queryFn: async () => {
      const res = await adminAPI.getFaq();
      return res.data;
    },
  });

  const addMutation = useMutation({
    mutationFn: () => adminAPI.addFaq(formData),
    onSuccess: () => {
      toast.success('FAQ added successfully');
      queryClient.invalidateQueries({ queryKey: ['admin-faq'] });
      setFormData({ question: '', answer: '' });
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.msg || 'Failed to add FAQ');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => adminAPI.deleteFaq(id),
    onSuccess: () => {
      toast.success('FAQ deleted successfully');
      queryClient.invalidateQueries({ queryKey: ['admin-faq'] });
      setDeleteDialogOpen(false);
      setFaqToDelete(null);
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.msg || 'Failed to delete FAQ');
    },
  });

  const handleAddFaq = () => {
    if (formData.question.trim() && formData.answer.trim()) {
      addMutation.mutate();
    }
  };

  const handleDeleteClick = (faq: FaqItem) => {
    setFaqToDelete(faq);
    setDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = () => {
    if (faqToDelete) {
      deleteMutation.mutate(faqToDelete.id);
    }
  };

  const handleAccordionChange = (id: number) => (event: React.SyntheticEvent, isExpanded: boolean) => {
    setExpanded(isExpanded ? id : false);
  };

  const faqs: FaqItem[] = data?.data || [];

  if (error) {
    return (
      <Alert severity="error" sx={{ mt: 2, borderRadius: 2 }}>
        Failed to load FAQ
      </Alert>
    );
  }

  return (
    <Box width="100%">
      {/* Header */}
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          mb: 3,
          width: '100%',
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <Box
            sx={{
              width: 48,
              height: 48,
              borderRadius: 2,
              bgcolor: 'action.hover',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <FaqIcon sx={{ fontSize: 24, color: 'text.secondary' }} />
          </Box>
          <Box>
            <Typography variant="h5" fontWeight="bold" sx={{ fontSize: '1.5rem', mb: 0.5 }}>
              FAQ
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ fontSize: '14px' }}>
              Add or delete FAQs displayed on your website
            </Typography>
          </Box>
        </Box>
        <Button
          variant="outlined"
          startIcon={<RefreshIcon />}
          onClick={() => refetch()}
          sx={{
            textTransform: 'none',
            fontWeight: 600,
            borderColor: 'divider',
            color: 'text.secondary',
            '&:hover': {
              borderColor: 'text.secondary',
              bgcolor: 'action.hover',
            },
          }}
        >
          Refresh
        </Button>
      </Box>

      {/* Main Content - Two Column Layout */}
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '450px 1fr' }, gap: 3 }}>
        {/* Left Column - Add New FAQ */}
        <Paper
          elevation={0}
          sx={{
            p: 2.5,
            border: '1px solid',
            borderColor: 'divider',
            borderRadius: 2,
            height: 'fit-content',
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
            <AddIcon sx={{ fontSize: 18 }} />
            <Typography variant="subtitle1" fontWeight={600} sx={{ fontSize: '15px' }}>
              Add New FAQ
            </Typography>
          </Box>

          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
            {/* Question Field */}
            <Box>
              <Typography variant="caption" fontWeight={600} sx={{ mb: 0.5, display: 'block', fontSize: '12px' }}>
                Question
              </Typography>
              <TextField
                fullWidth
                size="small"
                placeholder="Enter your question here"
                value={formData.question}
                onChange={(e) => setFormData({ ...formData, question: e.target.value })}
                sx={{
                  '& .MuiOutlinedInput-root': {
                    borderRadius: 1.5,
                    fontSize: '14px',
                    '& fieldset': { borderColor: 'divider' },
                    '&:hover fieldset': { borderColor: 'text.disabled' },
                    '&.Mui-focused fieldset': { borderColor: 'primary.main' },
                  },
                  '& .MuiInputBase-input': {
                    padding: '8px 12px',
                  },
                }}
              />
            </Box>

            {/* Answer Field */}
            <Box>
              <Typography variant="caption" fontWeight={600} sx={{ mb: 0.5, display: 'block', fontSize: '12px' }}>
                Answer
              </Typography>
              <TextField
                fullWidth
                multiline
                rows={4}
                size="small"
                placeholder="Enter your answer here"
                value={formData.answer}
                onChange={(e) => setFormData({ ...formData, answer: e.target.value })}
                sx={{
                  '& .MuiOutlinedInput-root': {
                    borderRadius: 1.5,
                    fontSize: '14px',
                    '& fieldset': { borderColor: 'divider' },
                    '&:hover fieldset': { borderColor: 'text.disabled' },
                    '&.Mui-focused fieldset': { borderColor: 'primary.main' },
                  },
                  '& .MuiInputBase-input': {
                    padding: '8px 12px',
                  },
                }}
              />
            </Box>

            {/* Add Button */}
            <Button
              variant="contained"
              fullWidth
              startIcon={<AddIcon />}
              onClick={handleAddFaq}
              disabled={addMutation.isPending || !formData.question.trim() || !formData.answer.trim()}
              sx={{
                textTransform: 'none',
                fontWeight: 600,
                height: 38,
                fontSize: '14px',
                mt: 0.5,
                bgcolor: '#1a1a1a',
                '&:hover': { bgcolor: '#000' },
                borderRadius: 1.5,
              }}
            >
              {addMutation.isPending ? <CircularProgress size={18} sx={{ color: 'white' }} /> : 'Add FAQ'}
            </Button>
          </Box>
        </Paper>

        {/* Right Column - Existing FAQs */}
        <Paper
          elevation={0}
          sx={{
            p: 2.5,
            border: '1px solid',
            borderColor: 'divider',
            borderRadius: 2,
            minHeight: 400,
          }}
        >
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1.5 }}>
            <Typography variant="subtitle1" fontWeight={600} sx={{ fontSize: '15px' }}>
              Existing FAQs
            </Typography>
            <Typography variant="caption" color="text.secondary" sx={{ fontSize: '12px' }}>
              {faqs.length} {faqs.length === 1 ? 'item' : 'items'}
            </Typography>
          </Box>

          {isLoading ? (
            <PageLoader inline subtitle="Loading FAQs…" />
          ) : faqs.length === 0 ? (
            <Box
              sx={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                minHeight: 280,
                textAlign: 'center',
              }}
            >
              <NoFaqIcon sx={{ fontSize: 56, color: 'text.disabled', mb: 1.5 }} />
              <Typography variant="subtitle1" color="text.secondary" gutterBottom sx={{ fontSize: '15px', fontWeight: 600 }}>
                No FAQs yet
              </Typography>
              <Typography variant="caption" color="text.secondary" sx={{ fontSize: '12px' }}>
                Add your first FAQ using the form on the left
              </Typography>
            </Box>
          ) : (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
              {faqs.map((faq) => (
                <Accordion
                  key={faq.id}
                  expanded={expanded === faq.id}
                  onChange={handleAccordionChange(faq.id)}
                  elevation={0}
                  sx={{
                    border: '1px solid',
                    borderColor: 'divider',
                    borderRadius: '6px !important',
                    '&:before': { display: 'none' },
                    '&.Mui-expanded': {
                      margin: 0,
                      borderColor: 'text.secondary',
                    },
                  }}
                >
                  <AccordionSummary
                    expandIcon={<ExpandMoreIcon sx={{ fontSize: 20 }} />}
                    sx={{
                      minHeight: 48,
                      '&.Mui-expanded': {
                        minHeight: 48,
                      },
                      '& .MuiAccordionSummary-content': {
                        my: 1,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        pr: 0.5,
                      },
                    }}
                  >
                    <Typography fontWeight={600} sx={{ flex: 1, pr: 1.5, fontSize: '14px' }}>
                      {faq.question}
                    </Typography>
                    <IconButton
                      size="small"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteClick(faq);
                      }}
                      disabled={deleteMutation.isPending}
                      sx={{
                        width: 28,
                        height: 28,
                        color: 'text.secondary',
                        '&:hover': {
                          color: '#d32f2f',
                          bgcolor: '#fee',
                        },
                      }}
                    >
                      <DeleteIcon sx={{ fontSize: 16 }} />
                    </IconButton>
                  </AccordionSummary>
                  <AccordionDetails sx={{ pt: 0, pb: 1.5, px: 2 }}>
                    <Typography
                      variant="body2"
                      color="text.secondary"
                      sx={{
                        whiteSpace: 'pre-wrap',
                        lineHeight: 1.5,
                        fontSize: '13px',
                      }}
                    >
                      {faq.answer}
                    </Typography>
                  </AccordionDetails>
                </Accordion>
              ))}
            </Box>
          )}
        </Paper>
      </Box>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onClose={() => setDeleteDialogOpen(false)}>
        <DialogTitle>Delete FAQ</DialogTitle>
        <DialogContent>
          <Typography color="text.secondary">
            Are you sure you want to delete this FAQ?
          </Typography>
          {faqToDelete && (
            <Box sx={{ mt: 2, p: 2, bgcolor: 'action.hover', borderRadius: 1 }}>
              <Typography variant="body2" fontWeight={600} gutterBottom>
                {faqToDelete.question}
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ fontSize: '13px' }}>
                {faqToDelete.answer.substring(0, 100)}
                {faqToDelete.answer.length > 100 ? '...' : ''}
              </Typography>
            </Box>
          )}
        </DialogContent>
        <DialogActions sx={{ p: 2.5 }}>
          <Button onClick={() => setDeleteDialogOpen(false)} sx={{ textTransform: 'none' }}>
            Cancel
          </Button>
          <Button
            variant="contained"
            color="error"
            onClick={handleDeleteConfirm}
            disabled={deleteMutation.isPending}
            sx={{ textTransform: 'none' }}
          >
            {deleteMutation.isPending ? <CircularProgress size={20} /> : 'Delete'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default AdminFaq;
