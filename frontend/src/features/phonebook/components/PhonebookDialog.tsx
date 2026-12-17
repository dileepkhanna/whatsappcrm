import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  Box,
  CircularProgress,
} from '@mui/material';
import { useMutation } from '@tanstack/react-query';
import { client } from '../../../api/client';
import toast from 'react-hot-toast';

interface PhonebookDialogProps {
  open: boolean;
  onClose: () => void;
  phonebook?: any;
  onSuccess: () => void;
}

const PhonebookDialog = ({ open, onClose, phonebook, onSuccess }: PhonebookDialogProps) => {
  const [name, setName] = useState('');

  useEffect(() => {
    if (phonebook) {
      setName(phonebook.name || '');
    } else {
      setName('');
    }
  }, [phonebook, open]);

  const mutation = useMutation({
    mutationFn: async (name: string) => {
      const response = await client.post('/api/phonebook/add', { name });
      return response.data;
    },
    onSuccess: (data) => {
      if (data.success) {
        toast.success(data.msg);
        onSuccess();
      } else {
        toast.error(data.msg);
      }
    },
    onError: () => {
      toast.error('Failed to add phonebook');
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim()) {
      toast.error('Phonebook name is required');
      return;
    }

    mutation.mutate(name);
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <form onSubmit={handleSubmit}>
        <DialogTitle>
          {phonebook ? 'Edit Phonebook' : 'Add New Phonebook'}
        </DialogTitle>

        <DialogContent>
          <Box sx={{ mt: 1 }}>
            <TextField
              label="Phonebook Name"
              fullWidth
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={mutation.isPending}
              placeholder="e.g., Marketing Contacts, Sales Leads"
              autoFocus
            />
          </Box>
        </DialogContent>

        <DialogActions>
          <Button onClick={onClose} disabled={mutation.isPending}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant="contained"
            disabled={mutation.isPending}
          >
            {mutation.isPending ? (
              <CircularProgress size={24} />
            ) : phonebook ? (
              'Update'
            ) : (
              'Create'
            )}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
};

export default PhonebookDialog;
