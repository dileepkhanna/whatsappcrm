import { useState } from 'react';
import {
  Box,
  Paper,
  Button,
  TextField,
  Typography,
  IconButton,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Checkbox,
  CircularProgress,
  Divider,
  List,
  ListItem,
  ListItemButton,
  ListItemText,
  ListItemIcon,
} from '@mui/material';
import {
  ContactsOutlined as PhonebookIcon,
  Add as AddIcon,
  FileUpload as FileUploadIcon,
  FileDownload as FileDownloadIcon,
  Menu as MenuIcon,
  Delete as DeleteIcon,
  PersonAdd as PersonAddIcon,
  Edit as EditIcon,
} from '@mui/icons-material';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { client } from '../../api/client';
import PageLoader from '../../components/common/PageLoader';
import toast from 'react-hot-toast';
import ContactDialog from './components/ContactDialog';
import ImportDialog from './components/ImportDialog';

interface Phonebook {
  id: number;
  name: string;
  contactCount: number;
  uid: string;
  createdAt?: string;
}

interface Contact {
  id: number;
  name: string;
  mobile: string;
  phonebook_id: number;
  phonebook_name: string;
  var1?: string;
  var2?: string;
  var3?: string;
  var4?: string;
  var5?: string;
  createdAt?: string;
}

const Phonebook = () => {
  const [selectedPhonebook, setSelectedPhonebook] = useState<Phonebook | null>(null);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(100);
  const [selectedContacts, setSelectedContacts] = useState<number[]>([]);
  const [contactDialogOpen, setContactDialogOpen] = useState(false);
  const [importDialogOpen, setImportDialogOpen] = useState(false);
  const [editingContact, setEditingContact] = useState<Contact | null>(null);
  const [phonebookName, setPhonebookName] = useState('');

  const queryClient = useQueryClient();

  // Fetch phonebooks
  const { data: phonebooksData, isLoading: phonebooksLoading } = useQuery({
    queryKey: ['phonebooks'],
    queryFn: async () => {
      const response = await client.get('/api/phonebook/get_by_uid');
      return response.data;
    },
  });

  const phonebooks: Phonebook[] = phonebooksData?.data || [];

  // Fetch contacts for selected phonebook
  const { data: contactsData, isLoading: contactsLoading } = useQuery({
    queryKey: ['contacts', selectedPhonebook?.id],
    queryFn: async () => {
      if (!selectedPhonebook) return { data: [] };
      const response = await client.get('/api/phonebook/get_uid_contacts');
      return response.data;
    },
    enabled: !!selectedPhonebook,
  });

  const allContacts: Contact[] = contactsData?.data || [];
  const contacts = selectedPhonebook
    ? allContacts.filter((c) => c.phonebook_id === selectedPhonebook.id)
    : [];

  // Add phonebook mutation
  const addPhonebookMutation = useMutation({
    mutationFn: async (name: string) => {
      const response = await client.post('/api/phonebook/add', { name });
      return response.data;
    },
    onSuccess: (data) => {
      if (data.success) {
        toast.success(data.msg);
        queryClient.invalidateQueries({ queryKey: ['phonebooks'] });
        setPhonebookName('');
      } else {
        toast.error(data.msg);
      }
    },
    onError: () => {
      toast.error('Failed to add phonebook');
    },
  });

  // Delete phonebook mutation
  const deletePhonebookMutation = useMutation({
    mutationFn: async (id: number) => {
      const response = await client.post('/api/phonebook/del_phonebook', { id });
      return response.data;
    },
    onSuccess: (data) => {
      if (data.success) {
        toast.success(data.msg);
        queryClient.invalidateQueries({ queryKey: ['phonebooks'] });
        setSelectedPhonebook(null);
      } else {
        toast.error(data.msg);
      }
    },
    onError: () => {
      toast.error('Failed to delete phonebook');
    },
  });

  // Delete contacts mutation
  const deleteContactsMutation = useMutation({
    mutationFn: async (contactIds: number[]) => {
      const response = await client.post('/api/phonebook/del_contacts', {
        selected: contactIds,
      });
      return response.data;
    },
    onSuccess: (data) => {
      if (data.success) {
        toast.success(data.msg);
        queryClient.invalidateQueries({ queryKey: ['contacts'] });
        queryClient.invalidateQueries({ queryKey: ['phonebooks'] });
        setSelectedContacts([]);
      } else {
        toast.error(data.msg);
      }
    },
    onError: () => {
      toast.error('Failed to delete contacts');
    },
  });

  const handleAddPhonebook = () => {
    if (!phonebookName.trim()) {
      toast.error('Please enter a phonebook name');
      return;
    }
    addPhonebookMutation.mutate(phonebookName);
  };

  const handleDeletePhonebook = (phonebook: Phonebook) => {
    if (window.confirm(`Delete phonebook "${phonebook.name}"? This will also delete all contacts in it.`)) {
      deletePhonebookMutation.mutate(phonebook.id);
    }
  };

  const handleAddContact = () => {
    if (!selectedPhonebook) {
      toast.error('Please select a phonebook first');
      return;
    }
    setEditingContact(null);
    setContactDialogOpen(true);
  };

  const handleEditContact = (contact: Contact) => {
    setEditingContact(contact);
    setContactDialogOpen(true);
  };

  // Export the selected phonebook's contacts to a CSV file (client-side).
  const handleExport = () => {
    if (contacts.length === 0) {
      toast.error('No contacts to export');
      return;
    }
    const headers = ['name', 'mobile', 'var1', 'var2', 'var3', 'var4', 'var5', 'date'];
    const escape = (v: any) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows = contacts.map((c) =>
      [
        c.name,
        c.mobile,
        c.var1,
        c.var2,
        c.var3,
        c.var4,
        c.var5,
        c.createdAt ? new Date(c.createdAt).toLocaleString() : '',
      ]
        .map(escape)
        .join(',')
    );
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(selectedPhonebook?.name || 'contacts').replace(/[^a-z0-9_-]+/gi, '_')}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
    toast.success(`Exported ${contacts.length} contact(s)`);
  };

  const handleDeleteSelected = () => {
    if (selectedContacts.length === 0) {
      toast.error('No contacts selected');
      return;
    }
    if (window.confirm(`Delete ${selectedContacts.length} selected contact(s)?`)) {
      deleteContactsMutation.mutate(selectedContacts);
    }
  };

  const handleSelectAll = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.checked) {
      setSelectedContacts(contacts.map((c) => c.id));
    } else {
      setSelectedContacts([]);
    }
  };

  const handleSelectContact = (contactId: number) => {
    setSelectedContacts((prev) =>
      prev.includes(contactId)
        ? prev.filter((id) => id !== contactId)
        : [...prev, contactId]
    );
  };

  const handleChangePage = (event: unknown, newPage: number) => {
    setPage(newPage);
  };

  const handleChangeRowsPerPage = (event: React.ChangeEvent<HTMLInputElement>) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  const paginatedContacts = contacts.slice(
    page * rowsPerPage,
    page * rowsPerPage + rowsPerPage
  );

  return (
    <Box sx={{ bgcolor: 'background.default', minHeight: '100vh', p: { xs: 1.5, sm: 3 } }}>
      <Box sx={{ maxWidth: 1600, margin: '0 auto' }}>
        {/* Header */}
        <Box sx={{ mb: 3, display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <PhonebookIcon sx={{ fontSize: 26, color: 'text.primary' }} />
          <Box>
            <Typography
              variant="h4"
              sx={{
                fontWeight: 600,
                fontSize: '20px',
                color: 'text.primary',
                lineHeight: 1.2,
                mb: 0.25,
              }}
            >
              Phonebook
            </Typography>
            <Typography variant="body2" sx={{ color: 'text.secondary', fontSize: '12px' }}>
              Manage contacts and phonebooks
            </Typography>
          </Box>
        </Box>

        {/* Main Content */}
        <Box
          sx={{
            display: 'flex',
            flexDirection: { xs: 'column', md: 'row' },
            gap: 2,
            height: { xs: 'auto', md: 'calc(100vh - 180px)' },
          }}
        >
          {/* Left Panel - Phonebooks List */}
          <Paper
            sx={{
              width: { xs: '100%', md: 280 },
              flexShrink: 0,
              maxHeight: { xs: 320, md: 'none' },
              border: '1px solid',
              borderColor: 'divider',
              boxShadow: 'none',
              borderRadius: '6px',
              bgcolor: 'background.paper',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
            }}
          >
            {/* Phonebooks Header */}
            <Box sx={{ p: 2, borderBottom: '1px solid', borderColor: 'divider' }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5 }}>
                <MenuIcon sx={{ fontSize: 18, color: 'text.secondary' }} />
                <Typography sx={{ fontSize: '13px', fontWeight: 600, color: 'text.primary' }}>
                  Phonebooks
                </Typography>
              </Box>
              <Typography sx={{ fontSize: '11px', color: 'text.secondary', mb: 1.5 }}>
                {phonebooks.length} total
              </Typography>

              {/* Add Phonebook Input */}
              <TextField
                fullWidth
                size="small"
                placeholder="New phonebook name"
                value={phonebookName}
                onChange={(e) => setPhonebookName(e.target.value)}
                onKeyPress={(e) => {
                  if (e.key === 'Enter') {
                    handleAddPhonebook();
                  }
                }}
                sx={{
                  '& .MuiOutlinedInput-root': {
                    fontSize: '12px',
                    bgcolor: 'background.paper',
                  },
                }}
              />
              <Button
                fullWidth
                variant="contained"
                startIcon={<AddIcon sx={{ fontSize: 16 }} />}
                onClick={handleAddPhonebook}
                disabled={addPhonebookMutation.isPending}
                sx={{
                  mt: 1,
                  bgcolor: '#008069',
                  fontSize: '12px',
                  textTransform: 'none',
                  py: 0.75,
                  fontWeight: 600,
                  borderRadius: 1.5,
                  boxShadow: 'none',
                  '&:hover': {
                    bgcolor: '#006854',
                    boxShadow: 'none',
                  },
                }}
              >
                Add Phonebook
              </Button>
            </Box>

            {/* Phonebooks List */}
            <Box sx={{ flex: 1, overflow: 'auto' }}>
              {phonebooksLoading ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
                  <CircularProgress size={24} />
                </Box>
              ) : phonebooks.length === 0 ? (
                <Box sx={{ p: 3, textAlign: 'center' }}>
                  <PhonebookIcon sx={{ fontSize: 48, color: 'text.disabled', mb: 1 }} />
                  <Typography sx={{ fontSize: '12px', color: 'text.secondary' }}>
                    No phonebooks yet
                  </Typography>
                </Box>
              ) : (
                <List sx={{ p: 0 }}>
                  {phonebooks.map((phonebook) => (
                    <ListItem
                      key={phonebook.id}
                      disablePadding
                      sx={{
                        borderBottom: '1px solid',
                        borderColor: 'divider',
                        bgcolor:
                          selectedPhonebook?.id === phonebook.id
                            ? 'action.hover'
                            : 'transparent',
                      }}
                    >
                      <ListItemButton
                        onClick={() => setSelectedPhonebook(phonebook)}
                        sx={{ py: 1.5, px: 2, pr: 1 }}
                      >
                        <ListItemIcon sx={{ minWidth: 36 }}>
                          <PhonebookIcon sx={{ fontSize: 20, color: 'text.secondary' }} />
                        </ListItemIcon>
                        <ListItemText
                          primary={phonebook.name}
                          secondary={`${phonebook.contactCount || 0} contacts`}
                          primaryTypographyProps={{
                            fontSize: '13px',
                            fontWeight: 500,
                            color: 'text.primary',
                            noWrap: true,
                          }}
                          secondaryTypographyProps={{
                            fontSize: '11px',
                            color: 'text.secondary',
                          }}
                        />
                        <Box
                          sx={{ display: 'flex', gap: 0.5 }}
                          onClick={(e) => e.stopPropagation()}
                        >
                          <IconButton
                            size="small"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedPhonebook(phonebook);
                              handleAddContact();
                            }}
                            sx={{
                              bgcolor: '#008069',
                              color: 'white',
                              width: 28,
                              height: 28,
                              '&:hover': {
                                bgcolor: '#006854',
                              },
                            }}
                            title="Add Contact"
                          >
                            <PersonAddIcon sx={{ fontSize: 16 }} />
                          </IconButton>
                          <IconButton
                            size="small"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeletePhonebook(phonebook);
                            }}
                            sx={{
                              bgcolor: '#f44336',
                              color: 'white',
                              width: 28,
                              height: 28,
                              '&:hover': {
                                bgcolor: '#d32f2f',
                              },
                            }}
                            title="Delete Phonebook"
                          >
                            <DeleteIcon sx={{ fontSize: 16 }} />
                          </IconButton>
                        </Box>
                      </ListItemButton>
                    </ListItem>
                  ))}
                </List>
              )}
            </Box>
          </Paper>

          {/* Right Panel - Contacts Table */}
          <Paper
            sx={{
              flex: 1,
              minWidth: 0,
              minHeight: { xs: 420, md: 0 },
              border: '1px solid',
              borderColor: 'divider',
              boxShadow: 'none',
              borderRadius: '6px',
              bgcolor: 'background.paper',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
            }}
          >
            {/* Contacts header */}
            <Box sx={{ borderBottom: '1px solid', borderColor: 'divider', px: 2, py: 1.5, display: 'flex', alignItems: 'center', gap: 1 }}>
              <PhonebookIcon sx={{ fontSize: 18, color: '#008069' }} />
              <Typography sx={{ fontSize: '13px', fontWeight: 600, color: 'text.primary' }}>
                {selectedPhonebook ? selectedPhonebook.name : 'Contacts'}
              </Typography>
              {selectedPhonebook && (
                <Typography sx={{ fontSize: '12px', color: 'text.secondary' }}>
                  • {contacts.length} contact{contacts.length === 1 ? '' : 's'}
                </Typography>
              )}
            </Box>

            {/* Actions Bar */}
            {selectedPhonebook && (
              <Box
                sx={{
                  p: { xs: 1.5, sm: 2 },
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: 1,
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  borderBottom: '1px solid',
                  borderColor: 'divider',
                }}
              >
                <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                  <Button
                    size="small"
                    startIcon={<AddIcon sx={{ fontSize: 16 }} />}
                    onClick={handleAddContact}
                    sx={{
                      textTransform: 'none',
                      fontSize: '12px',
                      fontWeight: 500,
                    }}
                  >
                    Add Contact
                  </Button>
                  <Button
                    size="small"
                    startIcon={<FileUploadIcon sx={{ fontSize: 16 }} />}
                    onClick={() => setImportDialogOpen(true)}
                    sx={{
                      textTransform: 'none',
                      fontSize: '12px',
                      fontWeight: 500,
                    }}
                  >
                    Import
                  </Button>
                </Box>
                <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                  {selectedContacts.length > 0 && (
                    <Button
                      size="small"
                      color="error"
                      startIcon={<DeleteIcon sx={{ fontSize: 16 }} />}
                      onClick={handleDeleteSelected}
                      sx={{ textTransform: 'none', fontSize: '12px', fontWeight: 500 }}
                    >
                      Delete ({selectedContacts.length})
                    </Button>
                  )}
                  <Button
                    size="small"
                    startIcon={<FileDownloadIcon sx={{ fontSize: 16 }} />}
                    onClick={handleExport}
                    sx={{ textTransform: 'none', fontSize: '12px', fontWeight: 500 }}
                  >
                    Export
                  </Button>
                </Box>
              </Box>
            )}

            {/* Content Area */}
            <Box sx={{ flex: 1, overflow: 'auto' }}>
              {!selectedPhonebook ? (
                <Box
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    height: '100%',
                    flexDirection: 'column',
                    color: 'text.disabled',
                  }}
                >
                  <PhonebookIcon sx={{ fontSize: 64, mb: 2 }} />
                  <Typography sx={{ fontSize: '13px', color: 'text.secondary' }}>
                    Select a phonebook to view contacts
                  </Typography>
                </Box>
              ) : contactsLoading ? (
                <PageLoader inline subtitle="Loading contacts…" />
              ) : contacts.length === 0 ? (
                <Box
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    height: '100%',
                    flexDirection: 'column',
                  }}
                >
                  <Typography sx={{ fontSize: '13px', color: 'text.secondary', mb: 2 }}>
                    No rows
                  </Typography>
                  <Button
                    variant="contained"
                    startIcon={<AddIcon />}
                    onClick={handleAddContact}
                    sx={{
                      textTransform: 'none',
                      bgcolor: '#008069',
                      fontSize: '12px',
                      fontWeight: 600,
                      borderRadius: 1.5,
                      boxShadow: 'none',
                      '&:hover': {
                        bgcolor: '#006854',
                        boxShadow: 'none',
                      },
                    }}
                  >
                    Add First Contact
                  </Button>
                </Box>
              ) : (
                <>
                  <TableContainer sx={{ flex: 1 }}>
                    <Table size="small" stickyHeader>
                      <TableHead>
                        <TableRow sx={{ bgcolor: 'action.hover' }}>
                          <TableCell padding="checkbox" sx={{ bgcolor: 'action.hover' }}>
                            <Checkbox
                              size="small"
                              checked={
                                contacts.length > 0 &&
                                selectedContacts.length === contacts.length
                              }
                              indeterminate={
                                selectedContacts.length > 0 &&
                                selectedContacts.length < contacts.length
                              }
                              onChange={handleSelectAll}
                            />
                          </TableCell>
                          <TableCell
                            sx={{
                              fontSize: '11px',
                              fontWeight: 600,
                              color: 'text.secondary',
                              py: 1.25,
                              bgcolor: 'action.hover',
                            }}
                          >
                            NAME
                          </TableCell>
                          <TableCell
                            sx={{
                              fontSize: '11px',
                              fontWeight: 600,
                              color: 'text.secondary',
                              py: 1.25,
                              bgcolor: 'action.hover',
                            }}
                          >
                            PHONEBOOK
                          </TableCell>
                          <TableCell
                            sx={{
                              fontSize: '11px',
                              fontWeight: 600,
                              color: 'text.secondary',
                              py: 1.25,
                              bgcolor: 'action.hover',
                            }}
                          >
                            MOBILE NUMBER
                          </TableCell>
                          <TableCell
                            sx={{
                              fontSize: '11px',
                              fontWeight: 600,
                              color: 'text.secondary',
                              py: 1.25,
                              bgcolor: 'action.hover',
                            }}
                          >
                            VARIABLE 1
                          </TableCell>
                          <TableCell
                            sx={{
                              fontSize: '11px',
                              fontWeight: 600,
                              color: 'text.secondary',
                              py: 1.25,
                              bgcolor: 'action.hover',
                            }}
                          >
                            VARIABLE 2
                          </TableCell>
                          <TableCell
                            sx={{
                              fontSize: '11px',
                              fontWeight: 600,
                              color: 'text.secondary',
                              py: 1.25,
                              bgcolor: 'action.hover',
                            }}
                          >
                            VARIABLE 3
                          </TableCell>
                          <TableCell
                            sx={{
                              fontSize: '11px',
                              fontWeight: 600,
                              color: 'text.secondary',
                              py: 1.25,
                              bgcolor: 'action.hover',
                            }}
                          >
                            VARIABLE 4
                          </TableCell>
                          <TableCell
                            sx={{
                              fontSize: '11px',
                              fontWeight: 600,
                              color: 'text.secondary',
                              py: 1.25,
                              bgcolor: 'action.hover',
                            }}
                          >
                            VARIABLE 5
                          </TableCell>
                          <TableCell
                            sx={{
                              fontSize: '11px',
                              fontWeight: 600,
                              color: 'text.secondary',
                              py: 1.25,
                              bgcolor: 'action.hover',
                            }}
                          >
                            DATE
                          </TableCell>
                          <TableCell
                            align="right"
                            sx={{
                              fontSize: '11px',
                              fontWeight: 600,
                              color: 'text.secondary',
                              py: 1.25,
                              bgcolor: 'action.hover',
                            }}
                          >
                            ACTIONS
                          </TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {paginatedContacts.map((contact) => (
                          <TableRow
                            key={contact.id}
                            hover
                            sx={{ '&:hover': { bgcolor: 'action.hover' } }}
                          >
                            <TableCell padding="checkbox">
                              <Checkbox
                                size="small"
                                checked={selectedContacts.includes(contact.id)}
                                onChange={() => handleSelectContact(contact.id)}
                              />
                            </TableCell>
                            <TableCell sx={{ fontSize: '12px', py: 1.5 }}>
                              {contact.name || '-'}
                            </TableCell>
                            <TableCell sx={{ fontSize: '12px', py: 1.5 }}>
                              {contact.phonebook_name || '-'}
                            </TableCell>
                            <TableCell sx={{ fontSize: '12px', py: 1.5 }}>
                              {contact.mobile || '-'}
                            </TableCell>
                            <TableCell sx={{ fontSize: '12px', py: 1.5 }}>
                              {contact.var1 || '-'}
                            </TableCell>
                            <TableCell sx={{ fontSize: '12px', py: 1.5 }}>
                              {contact.var2 || '-'}
                            </TableCell>
                            <TableCell sx={{ fontSize: '12px', py: 1.5 }}>
                              {contact.var3 || '-'}
                            </TableCell>
                            <TableCell sx={{ fontSize: '12px', py: 1.5 }}>
                              {contact.var4 || '-'}
                            </TableCell>
                            <TableCell sx={{ fontSize: '12px', py: 1.5 }}>
                              {contact.var5 || '-'}
                            </TableCell>
                            <TableCell
                              sx={{ fontSize: '12px', py: 1.5, color: 'text.secondary' }}
                            >
                              {contact.createdAt
                                ? new Date(contact.createdAt).toLocaleDateString()
                                : '-'}
                            </TableCell>
                            <TableCell align="right" sx={{ py: 1 }}>
                              <IconButton
                                size="small"
                                onClick={() => handleEditContact(contact)}
                                title="Edit contact"
                                sx={{ color: '#008069' }}
                              >
                                <EditIcon sx={{ fontSize: 16 }} />
                              </IconButton>
                              <IconButton
                                size="small"
                                onClick={() => {
                                  if (window.confirm('Delete this contact?')) {
                                    deleteContactsMutation.mutate([contact.id]);
                                  }
                                }}
                                title="Delete contact"
                                sx={{ color: '#f44336' }}
                              >
                                <DeleteIcon sx={{ fontSize: 16 }} />
                              </IconButton>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </TableContainer>

                  {/* Pagination */}
                  <Box
                    sx={{
                      display: 'flex',
                      justifyContent: 'flex-end',
                      alignItems: 'center',
                      p: 1,
                      borderTop: '1px solid',
                      borderColor: 'divider',
                    }}
                  >
                    <Typography sx={{ fontSize: '12px', color: 'text.secondary', mr: 2 }}>
                      Rows per page:
                    </Typography>
                    <TextField
                      select
                      size="small"
                      value={rowsPerPage}
                      onChange={handleChangeRowsPerPage}
                      SelectProps={{
                        native: true,
                      }}
                      sx={{
                        mr: 3,
                        '& .MuiOutlinedInput-root': {
                          fontSize: '12px',
                        },
                      }}
                    >
                      <option value={100}>100</option>
                      <option value={250}>250</option>
                      <option value={500}>500</option>
                    </TextField>
                    <Typography sx={{ fontSize: '12px', color: 'text.secondary' }}>
                      {`${page * rowsPerPage}-${Math.min(
                        (page + 1) * rowsPerPage,
                        contacts.length
                      )} of ${contacts.length}`}
                    </Typography>
                    <IconButton
                      size="small"
                      onClick={() => setPage(Math.max(0, page - 1))}
                      disabled={page === 0}
                      sx={{ ml: 1 }}
                    >
                      &lt;
                    </IconButton>
                    <IconButton
                      size="small"
                      onClick={() =>
                        setPage(
                          Math.min(
                            Math.ceil(contacts.length / rowsPerPage) - 1,
                            page + 1
                          )
                        )
                      }
                      disabled={
                        page >= Math.ceil(contacts.length / rowsPerPage) - 1
                      }
                    >
                      &gt;
                    </IconButton>
                  </Box>
                </>
              )}
            </Box>
          </Paper>
        </Box>

        {/* Dialogs */}
        <ContactDialog
          open={contactDialogOpen}
          onClose={() => {
            setContactDialogOpen(false);
            setEditingContact(null);
          }}
          contact={editingContact}
          phonebook={selectedPhonebook}
          onSuccess={() => {
            queryClient.invalidateQueries({ queryKey: ['contacts'] });
            queryClient.invalidateQueries({ queryKey: ['phonebooks'] });
            setContactDialogOpen(false);
            setEditingContact(null);
          }}
        />

        <ImportDialog
          open={importDialogOpen}
          onClose={() => setImportDialogOpen(false)}
          phonebook={selectedPhonebook}
          onSuccess={() => {
            queryClient.invalidateQueries({ queryKey: ['contacts'] });
            queryClient.invalidateQueries({ queryKey: ['phonebooks'] });
            setImportDialogOpen(false);
          }}
        />
      </Box>
    </Box>
  );
};

export default Phonebook;
