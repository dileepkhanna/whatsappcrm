import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  Box,
  Typography,
  Tabs,
  Tab,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Chip,
  CircularProgress,
} from '@mui/material';
import { Send as SendIcon } from '@mui/icons-material';
import { waFormsAPI, WhatsAppForm } from '../../../api/waforms.service';
import toast from 'react-hot-toast';

interface SendFormDialogProps {
  open: boolean;
  onClose: () => void;
  form: WhatsAppForm | null;
}

// Default country code applied when a number has no country code.
// India = 91. A bare 10-digit number like "9948318650" becomes "919948318650".
const DEFAULT_COUNTRY_CODE = '91';

const normalizePhone = (raw: string): string => {
  let digits = String(raw || '').replace(/\D/g, '');
  if (!digits) return '';
  // Bare 10-digit local number -> prepend default country code
  if (digits.length === 10) {
    digits = DEFAULT_COUNTRY_CODE + digits;
  }
  return digits;
};

const SendFormDialog = ({ open, onClose, form }: SendFormDialogProps) => {
  const [tabValue, setTabValue] = useState(0);
  const [loading, setLoading] = useState(false);
  const [phonebooks, setPhonebooks] = useState<any[]>([]);
  
  // Single send
  const [phoneNumber, setPhoneNumber] = useState('');
  const [customerName, setCustomerName] = useState('');
  
  // Bulk send
  const [phonebookId, setPhonebookId] = useState('');
  const [bulkPhoneNumbers, setBulkPhoneNumbers] = useState('');

  // Load phonebooks when dialog opens
  useEffect(() => {
    if (open) {
      loadPhonebooks();
    }
  }, [open]);

  const loadPhonebooks = async () => {
    try {
      const response = await fetch('/api/user/get-phonebooks', {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('wacrm_token')}`,
        },
      });
      const data = await response.json();
      if (data.success) {
        setPhonebooks(data.data || []);
      }
    } catch (error) {
      console.error('Failed to load phonebooks:', error);
    }
  };

  const handleReset = () => {
    setTabValue(0);
    setPhoneNumber('');
    setCustomerName('');
    setPhonebookId('');
    setBulkPhoneNumbers('');
  };

  const handleSendSingle = async () => {
    if (!form?.id) return;

    // Validate phone number
    if (!phoneNumber.trim()) {
      toast('Please enter a phone number', { icon: '⚠️' });
      return;
    }

    // Normalize: strip non-digits and default to India (91) for bare 10-digit numbers
    const phone = normalizePhone(phoneNumber);

    if (!/^\d{10,15}$/.test(phone)) {
      toast('Please enter a valid phone number (10-digit local or with country code)', { icon: '⚠️' });
      return;
    }

    try {
      setLoading(true);

      const response = await waFormsAPI.sendFormAuto({
        id: form.id,
        to: phone,
        customerName: customerName.trim() || undefined,
        templateName: 'form_invitation', // You can make this configurable
      });

      if (response.data.success) {
        toast.success(response.data.msg);
        handleReset();
        onClose();
      } else {
        toast(response.data.msg, { icon: '❌' });
      }
    } catch (error: any) {
      const errorMsg = error.response?.data?.msg || 'Failed to send form';
      toast(errorMsg, { icon: '❌' });
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleSendBulk = async () => {
    if (!form?.id) return;

    // Parse phone numbers from textarea and normalize (default India 91 for 10-digit)
    const numbers = bulkPhoneNumbers
      .split(/[\n,;]/)
      .map(n => normalizePhone(n))
      .filter(n => n.length > 0);

    if (numbers.length === 0 && !phonebookId) {
      toast('Please enter phone numbers or select a phonebook', { icon: '⚠️' });
      return;
    }

    try {
      setLoading(true);

      const response = await waFormsAPI.sendFormBulk({
        id: form.id,
        phonebookId: phonebookId ? Number(phonebookId) : undefined,
        phoneNumbers: numbers.length > 0 ? numbers : undefined,
      });

      if (response.data.success) {
        toast.success(response.data.msg);
        handleReset();
        onClose();
      } else {
        toast(response.data.msg, { icon: '❌' });
      }
    } catch (error: any) {
      const errorMsg = error.response?.data?.msg || 'Failed to send forms';
      toast(errorMsg, { icon: '❌' });
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>
        Send Form: {form?.name}
      </DialogTitle>

      <DialogContent dividers>
        <Tabs
          value={tabValue}
          onChange={(_, newValue) => setTabValue(newValue)}
          sx={{ mb: 3, borderBottom: 1, borderColor: 'divider' }}
        >
          <Tab label="Send to Single Contact" />
          <Tab label="Send Bulk" />
        </Tabs>

        {/* Single Send Tab */}
        {tabValue === 0 && (
          <Box display="flex" flexDirection="column" gap={2}>
            <TextField
              label="Phone Number"
              fullWidth
              required
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
              placeholder="9948318650 or +919948318650"
              helperText="10-digit numbers default to India (+91). Include country code for other countries."
            />

            <TextField
              label="Customer Name (Optional)"
              fullWidth
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="John Doe"
              helperText="Used in template message if conversation is not active"
            />

            <Box
              sx={{
                bgcolor: 'info.lighter',
                p: 2,
                borderRadius: 1,
                border: 1,
                borderColor: 'info.light',
              }}
            >
              <Typography variant="body2" color="info.dark">
                <strong>Auto-handling:</strong> If the conversation is active, the form will be sent directly.
                Otherwise, an approved template message will be sent first to start the conversation.
              </Typography>
            </Box>
          </Box>
        )}

        {/* Bulk Send Tab */}
        {tabValue === 1 && (
          <Box display="flex" flexDirection="column" gap={2}>
            <FormControl fullWidth>
              <InputLabel>Select Phonebook (Optional)</InputLabel>
              <Select
                value={phonebookId}
                onChange={(e) => setPhonebookId(e.target.value)}
                label="Select Phonebook (Optional)"
              >
                <MenuItem value="">
                  <em>None - Use manual numbers below</em>
                </MenuItem>
                {phonebooks.map((phonebook) => (
                  <MenuItem key={phonebook.id} value={phonebook.id}>
                    {phonebook.name} ({phonebook.contacts_count || 0} contacts)
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <Typography variant="body2" color="text.secondary" textAlign="center">
              OR
            </Typography>

            <TextField
              label="Phone Numbers"
              fullWidth
              multiline
              rows={6}
              value={bulkPhoneNumbers}
              onChange={(e) => setBulkPhoneNumbers(e.target.value)}
              placeholder="+1234567890&#10;+0987654321&#10;+1122334455"
              helperText="Enter one phone number per line, or separate with commas"
            />

            <Box
              sx={{
                bgcolor: 'warning.lighter',
                p: 2,
                borderRadius: 1,
                border: 1,
                borderColor: 'warning.light',
              }}
            >
              <Typography variant="body2" color="warning.dark">
                <strong>Rate Limiting:</strong> Forms will be sent with 1-second delays between each message
                to prevent rate limit errors. Large lists may take some time.
              </Typography>
            </Box>
          </Box>
        )}
      </DialogContent>

      <DialogActions>
        <Button onClick={onClose} disabled={loading}>
          Cancel
        </Button>
        <Button
          onClick={tabValue === 0 ? handleSendSingle : handleSendBulk}
          variant="contained"
          startIcon={loading ? <CircularProgress size={20} /> : <SendIcon />}
          disabled={loading}
        >
          {loading ? 'Sending...' : tabValue === 0 ? 'Send Form' : 'Send to All'}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default SendFormDialog;
