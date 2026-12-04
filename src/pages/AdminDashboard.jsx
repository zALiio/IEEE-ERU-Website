import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { supabase } from '../lib/supabaseClient';
import { ensureSettingsDefaults, getSettingValue } from '../lib/supabaseSettings';
import { cloneSiteCards, mergeSiteCardsWithDefaults, SITE_CARDS_KEY } from '../lib/siteCards';
import { parseEventReport, serializeEventReport } from '../lib/eventReport';
import { uploadImage } from '../lib/imageUpload';
import ImageCropper from '../components/ImageCropper';
import { 
  Users, Search, ExternalLink, 
  Trash2, RefreshCw, ChevronRight, LayoutDashboard, Settings, Shield,
  Plus, Image, Edit, Award, LayoutGrid, Zap, CheckCircle, Link as LinkIcon, MessageSquare, Eye, Paperclip
} from 'lucide-react';
import '../styles/Admin.css';

const normalizePositionName = (position) => (
  position === 'Projects' ? 'Event Planning' : position
);

const createEventDraft = () => ({
  title: '',
  date: '',
  location: '',
  description: '',
  full_description: '',
  documentation: [{ type: 'paragraph', text: '' }],
  category: 'PAST_EVENT',
  external_link: '',
  imageFile: null,
  galleryFiles: [],
});

const getEventDocumentation = (report) => {
  const blocks = parseEventReport(report || '');
  return blocks.length ? blocks : [{ type: 'paragraph', text: '' }];
};

const AdminDashboard = () => {
  const [activeTab, setActiveTab] = useState('applications');
  const [loading, setLoading] = useState(false);
  const [isSavingApplicant, setIsSavingApplicant] = useState(false);
  const [updatingApplicantId, setUpdatingApplicantId] = useState(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  
  const [applications, setApplications] = useState([]);
  const [communityMemberCount, setCommunityMemberCount] = useState(0);
  const [bestMembers, setBestMembers] = useState([]);
  const [highBoardMembers, setHighBoardMembers] = useState([]);
  const [events, setEvents] = useState([]);
  const [suggestions, setSuggestions] = useState([]);
  const [selectedApplicant, setSelectedApplicant] = useState(null);
  const [applicantDraft, setApplicantDraft] = useState(null);
  
  const [isAddingMember, setIsAddingMember] = useState(false);
  const [isEditingMember, setIsEditingMember] = useState(false);
  const [editingMember, setEditingMember] = useState(null);
  const [newMember, setNewMember] = useState({ name: '', role: '', unit: '', rank: '', imageFile: null });

  const [isAddingHighBoard, setIsAddingHighBoard] = useState(false);
  const [isEditingHighBoard, setIsEditingHighBoard] = useState(false);
  const [editingHighBoard, setEditingHighBoard] = useState(null);
  const [newHighBoard, setNewHighBoard] = useState({ name: '', role: '', bio: '', display_order: 0, imageFile: null });
  const [siteCards, setSiteCards] = useState(cloneSiteCards());
  const [editingSiteCard, setEditingSiteCard] = useState(null);
  const [siteCardType, setSiteCardType] = useState(null);
  const [isSavingSiteCards, setIsSavingSiteCards] = useState(false);
  const [cropRequest, setCropRequest] = useState(null);
  const [cropQueue, setCropQueue] = useState([]);

  const [isAddingEvent, setIsAddingEvent] = useState(false);
  const [isEditingEvent, setIsEditingEvent] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);
  const [newEvent, setNewEvent] = useState(createEventDraft);

  const [isFormOpen, setIsFormOpen] = useState(true); 

  const [websiteSettings, setWebsiteSettings] = useState({
    phone: '+20 11 58913093',
    email: 'ieee.eru.sb@gmail.com',
    facebook: 'https://facebook.com/IEEE.ERU.SB',
    instagram: 'https://instagram.com/ieee_erusb/',
    linkedin: 'https://linkedin.com/company/ieee-eru-sb/'
  });
  const [liveSheetUrl, setLiveSheetUrl] = useState('');
  const [isSavingSettings, setIsSavingSettings] = useState(false);

  const tabMeta = {
    applications: {
      label: 'Applications',
      description: 'Review join requests, export records, and manage recruitment status.',
    },
    best_members: {
      label: 'Best Members',
      description: 'Add, edit, or remove featured members from the branch spotlight.',
    },
    high_board: {
      label: 'High Board',
      description: 'Manage high board members shown on the board page.',
    },
    events: {
      label: 'Events',
      description: 'Create and update events, links, and event descriptions.',
    },
    suggestions: {
      label: 'Messages',
      description: 'Read messages submitted from the footer contact form.',
    },
    settings: {
      label: 'Settings',
      description: 'Update the public contact details shown across the website.',
    },
    site_cards: {
      label: 'Site Cards',
      description: 'Add, edit, or remove leadership and committee cards shown across the website.',
    },
  };

  const dashboardStats = [
    { label: 'Applications', value: applications.length, icon: Users, tone: 'text-primary' },
    { label: 'Members', value: communityMemberCount, icon: Award, tone: 'text-yellow-500' },
    { label: 'Events', value: events.length, icon: LayoutGrid, tone: 'text-green-500' },
    { label: 'Messages', value: suggestions.length, icon: MessageSquare, tone: 'text-pink-500' },
  ];

  useEffect(() => {
    const bootstrap = async () => {
      try {
        await ensureSettingsDefaults();
        fetchApplications();
        fetchBestMembers();
        fetchHighBoardMembers();
        fetchEvents();
        fetchSuggestions();
        fetchSettings();
      } catch (error) {
        console.error('Admin settings bootstrap failed:', error);
        fetchApplications();
        fetchBestMembers();
        fetchHighBoardMembers();
        fetchEvents();
        fetchSuggestions();
        fetchSettings();
      }
    };

    bootstrap();
  }, []);

  const fetchApplications = async () => {
    try {
      const res = await supabase.from('applications').select('*').order('created_at', { ascending: false });
      // support both `{ data }` and direct arrays returned by mocks
      const data = res && (res.data !== undefined ? res.data : res);
      console.log('fetchApplications result:', res);
      if (data) {
        setApplications(data.map((application) => ({
          ...application,
          position: normalizePositionName(application.position),
        })));
      }
    } catch (err) {
      console.error('fetchApplications error:', err);
    }
  };

  const fetchSuggestions = async () => {
    const { data } = await supabase.from('suggestions').select('*').order('created_at', { ascending: false });
    if (data) setSuggestions(data);
  };

  const fetchSettings = async () => {
    const { data } = await supabase.from('settings').select('*');
    if (data) {
      const openRecruit = getSettingValue(data, 'is_recruitment_open', true);
      setIsFormOpen(Boolean(openRecruit));

      const communityCount = getSettingValue(data, 'community_member_count', 77);
      setCommunityMemberCount(Number(communityCount) || 77);

      const sheetUrl = getSettingValue(data, 'live_sheet_url', '');
      setLiveSheetUrl(typeof sheetUrl === 'string' ? sheetUrl : '');
      
      const footerData = data.find(s => s.key === 'footer_settings');
      if (footerData) {
         try {
           const parsed = typeof footerData.value === 'string' ? JSON.parse(footerData.value) : footerData.value;
           setWebsiteSettings(prev => ({ ...prev, ...parsed }));
         } catch (error) {
           console.error('Footer settings parse failed:', error);
         }
      }

      const savedCards = getSettingValue(data, SITE_CARDS_KEY, null);
      if (savedCards) setSiteCards(mergeSiteCardsWithDefaults(savedCards));
    }
  };

  const saveSiteCards = async (cards) => {
    setIsSavingSiteCards(true);
    try {
      const { data: existingRows, error: selectError } = await supabase
        .from('settings')
        .select('id')
        .eq('key', SITE_CARDS_KEY);
      if (selectError) throw selectError;

      const serialized = JSON.stringify(cards);
      const result = existingRows && existingRows.length > 0
        ? await supabase.from('settings').update({ value: serialized }).eq('key', SITE_CARDS_KEY)
        : await supabase.from('settings').insert([{ key: SITE_CARDS_KEY, value: serialized }]);
      if (result.error) throw result.error;
      setSiteCards(cards);
      setEditingSiteCard(null);
      setSiteCardType(null);
    } catch (error) {
      console.error('Site cards save failed:', error);
      alert(error.message);
    } finally {
      setIsSavingSiteCards(false);
    }
  };

  const editSiteCard = (type, card) => {
    setSiteCardType(type);
    setEditingSiteCard({ ...card, imageFile: null });
  };

  const addSiteCard = (type) => {
    const newCard = type === 'officers'
      ? { id: `officer-${Date.now()}`, name: '', role: '', clearance: 'CLEARANCE_LVL_01', code: 'NEW-001', image_url: '', icon: 'ShieldCheck' }
      : type === 'committees'
        ? { id: `committee-${Date.now()}`, name: '', summary: '', responsibilities: [], image_url: '', icon: 'Settings' }
        : { id: `counselor-${Date.now()}`, name: '', position: '', image_url: '' };
    editSiteCard(type, newCard);
  };

  const deleteSiteCard = async (type, id) => {
    if (!confirm('Delete this site card?')) return;
    const cards = {
      ...siteCards,
      [type]: type === 'counselor' ? null : siteCards[type].filter(card => card.id !== id),
    };
    await saveSiteCards(cards);
  };

  const updateSiteCard = async (event) => {
    event.preventDefault();
    setIsSavingSiteCards(true);
    try {
      let imageUrl = editingSiteCard.image_url;
      if (editingSiteCard.imageFile) {
        imageUrl = await uploadImage(editingSiteCard.imageFile, 'member-avatars', 'site_card');
      }

      const updatedCard = { ...editingSiteCard, image_url: imageUrl };
      delete updatedCard.imageFile;
      const cards = {
        ...siteCards,
        [siteCardType]: siteCardType === 'counselor'
          ? updatedCard
          : siteCards[siteCardType].some(card => card.id === updatedCard.id)
            ? siteCards[siteCardType].map(card => card.id === updatedCard.id ? updatedCard : card)
            : [...siteCards[siteCardType], updatedCard],
      };
      await saveSiteCards(cards);
    } catch (error) {
      console.error('Site card update failed:', error);
      alert(error.message);
      setIsSavingSiteCards(false);
    }
  };

  const saveCommunityMemberCount = async (nextCount) => {
    setCommunityMemberCount(nextCount);

    const { data: existingRows, error: selectError } = await supabase
      .from('settings')
      .select('id')
      .eq('key', 'community_member_count');

    if (selectError) throw selectError;

    if (existingRows && existingRows.length > 0) {
      const { error: updateError } = await supabase
        .from('settings')
        .update({ value: String(nextCount) })
        .eq('key', 'community_member_count');

      if (updateError) throw updateError;
    } else {
      const { error: insertError } = await supabase
        .from('settings')
        .insert([{ key: 'community_member_count', value: String(nextCount) }]);

      if (insertError) throw insertError;
    }
  };

  const saveWebsiteSettings = async (e) => {
    e.preventDefault();
    setIsSavingSettings(true);
    try {
      const upsertSetting = async (key, value) => {
        const { data, error: selectError } = await supabase.from('settings').select('id').eq('key', key);
        if (selectError) throw selectError;

        if (data && data.length > 0) {
          const { error: updateError } = await supabase.from('settings').update({ value }).eq('key', key);
          if (updateError) throw updateError;
        } else {
          const { error: insertError } = await supabase.from('settings').insert([{ key, value }]);
          if (insertError) throw insertError;
        }
      };

      await upsertSetting('footer_settings', JSON.stringify(websiteSettings));
      await upsertSetting('live_sheet_url', liveSheetUrl.trim());
      alert('Settings Saved Successfully!');
    } catch (err) {
      alert("Error saving: " + err.message);
    }
    setIsSavingSettings(false);
  };

  const openLiveSpreadsheet = () => {
    if (!liveSheetUrl) {
      alert('Please set your Live Spreadsheet URL in Settings first.');
      return;
    }

    window.open(liveSheetUrl, '_blank', 'noopener,noreferrer');
  };

  const updateApplicantField = async (applicantId, updates) => {
    setUpdatingApplicantId(applicantId);

    try {
      const { error } = await supabase.from('applications').update(updates).eq('id', applicantId);
      if (error) throw error;

      setApplications(prev => prev.map(app => (
        app.id === applicantId ? { ...app, ...updates } : app
      )));
    } catch (error) {
      alert('Could not update applicant: ' + error.message);
    }

    setUpdatingApplicantId(null);
  };

  const openApplicantReview = (app) => {
    setSelectedApplicant(app);
    setApplicantDraft({
      status: app.status || 'pending',
      email_sent: app.email_sent ?? false,
    });
  };

  const saveApplicantReview = async () => {
    if (!selectedApplicant || !applicantDraft) return;

    setIsSavingApplicant(true);
    const updates = { status: applicantDraft.status };

    if (typeof applicantDraft.email_sent === 'boolean') {
      updates.email_sent = applicantDraft.email_sent;
    }

    try {
      const { error } = await supabase.from('applications').update(updates).eq('id', selectedApplicant.id);

      if (error) {
        if (Object.prototype.hasOwnProperty.call(updates, 'email_sent')) {
          const { error: statusOnlyError } = await supabase
            .from('applications')
            .update({ status: applicantDraft.status })
            .eq('id', selectedApplicant.id);

          if (statusOnlyError) throw statusOnlyError;
          alert('Status saved. If you want email tracking to persist, add an email_sent column to the applications table in Supabase.');
        } else {
          throw error;
        }
      } else {
        alert('Applicant updated successfully.');
      }

      // If status changed to 'accepted', auto-add to members table
      if (applicantDraft.status === 'accepted' && selectedApplicant.status !== 'accepted') {
        try {
          const { data: existingMember } = await supabase
            .from('members')
            .select('id')
            .eq('email', selectedApplicant.email)
            .single();

          if (!existingMember) {
            const { error: memberError } = await supabase.from('members').insert([
              {
                name: selectedApplicant.name || selectedApplicant.full_name || 'Unknown',
                email: selectedApplicant.email,
                phone: selectedApplicant.phone || null,
                role: 'Member',
                joined_at: new Date().toISOString(),
              },
            ]);

            if (memberError) {
              console.error('Error adding member:', memberError);
            } else {
              await saveCommunityMemberCount(communityMemberCount + 1);
              alert('Applicant added to members list.');
            }
          }
        } catch (memberErr) {
          console.error('Error checking/adding member:', memberErr);
        }
      }

      await fetchApplications();
      setSelectedApplicant(null);
      setApplicantDraft(null);
    } catch (err) {
      alert('Could not save applicant review: ' + err.message);
    }

    setIsSavingApplicant(false);
  };

  const deleteSuggestion = async (id) => {
     if(!confirm("Erase intelligence?")) return;
     await supabase.from('suggestions').delete().eq('id', id);
     fetchSuggestions();
  };

  const openImageCropper = (file, onComplete, aspectRatio) => {
    if (!file) return;
    setCropRequest({ file, onComplete, aspectRatio });
  };

  const queueImageCrops = (files, onComplete, aspectRatio) => {
    const requests = files.filter(Boolean).map(file => ({ file, onComplete, aspectRatio }));
    if (requests.length === 0) return;
    const [first, ...remaining] = requests;
    setCropQueue(remaining);
    setCropRequest(first);
  };

  const handleCropComplete = (croppedFile) => {
    cropRequest?.onComplete(croppedFile);
    if (cropQueue.length > 0) {
      const [next, ...remaining] = cropQueue;
      setCropQueue(remaining);
      setCropRequest(next);
    } else {
      setCropRequest(null);
    }
  };

  const fetchBestMembers = async () => {
    const { data } = await supabase.from('best_members').select('*').order('created_at', { ascending: true });
    if (data) setBestMembers(data);
  };

  const fetchHighBoardMembers = async () => {
    const { data } = await supabase
      .from('high_board')
      .select('*')
      .order('display_order', { ascending: true })
      .order('created_at', { ascending: true });

    if (data) setHighBoardMembers(data);
  };

  const fetchEvents = async () => {
    const { data } = await supabase.from('events').select('*').order('created_at', { ascending: false });
    if (data) setEvents(data);
  };

  const toggleForm = async () => {
    const newState = !isFormOpen;
    setIsFormOpen(newState);
    await supabase.from('settings').update({ value: String(newState) }).eq('key', 'is_recruitment_open');
  };

  const addBestMember = async (e) => {
    e.preventDefault();
    try {
      setLoading(true); setUploadProgress(20);
      let imageUrl = '';
      if (newMember.imageFile) {
        imageUrl = await uploadImage(newMember.imageFile, 'member-avatars', 'member');
      }
      setUploadProgress(70);
      await supabase.from('best_members').insert([{ name: newMember.name, role: newMember.role, unit: newMember.unit, rank: newMember.rank, image_url: imageUrl }]);
      setUploadProgress(100);
      setTimeout(() => { setIsAddingMember(false); setNewMember({ name: '', role: '', unit: '', rank: '', imageFile: null }); fetchBestMembers(); setLoading(false); setUploadProgress(0); }, 500);
    } catch (err) { setLoading(false); alert(err.message); }
  };

  const updateBestMember = async (e) => {
    e.preventDefault();
    try {
      setLoading(true); setUploadProgress(30);
      let img = editingMember.image_url;
      if (editingMember.imageFile) {
        img = await uploadImage(editingMember.imageFile, 'member-avatars', 'member_update');
      }
      setUploadProgress(80);
      await supabase.from('best_members').update({ name: editingMember.name, role: editingMember.role, unit: editingMember.unit, rank: editingMember.rank, image_url: img }).eq('id', editingMember.id);
      setUploadProgress(100);
      setTimeout(() => { setIsEditingMember(false); setEditingMember(null); fetchBestMembers(); setLoading(false); setUploadProgress(0); }, 500);
    } catch (err) { setLoading(false); alert(err.message); }
  };

  const deleteMember = async (id) => { if(confirm("Erase best member?")) { await supabase.from('best_members').delete().eq('id', id); fetchBestMembers(); } };

  const addHighBoardMember = async (e) => {
    e.preventDefault();

    try {
      setLoading(true);
      setUploadProgress(20);

      let imageUrl = '';
      if (newHighBoard.imageFile) {
        imageUrl = await uploadImage(newHighBoard.imageFile, 'member-avatars', 'high_board');
      }

      setUploadProgress(70);

      const { error: insertError } = await supabase.from('high_board').insert([
        {
          name: newHighBoard.name,
          role: newHighBoard.role,
          bio: newHighBoard.bio,
          display_order: Number(newHighBoard.display_order) || 0,
          image_url: imageUrl,
        }
      ]);

      if (insertError) throw insertError;

      setUploadProgress(100);
      setTimeout(() => {
        setIsAddingHighBoard(false);
        setNewHighBoard({ name: '', role: '', bio: '', display_order: 0, imageFile: null });
        fetchHighBoardMembers();
        setLoading(false);
        setUploadProgress(0);
      }, 500);
    } catch (err) {
      setLoading(false);
      alert(err.message);
    }
  };

  const updateHighBoardMember = async (e) => {
    e.preventDefault();

    try {
      setLoading(true);
      setUploadProgress(30);

      let img = editingHighBoard.image_url;
      if (editingHighBoard.imageFile) {
        img = await uploadImage(editingHighBoard.imageFile, 'member-avatars', 'high_board_update');
      }

      setUploadProgress(80);
      const { error: updateError } = await supabase
        .from('high_board')
        .update({
          name: editingHighBoard.name,
          role: editingHighBoard.role,
          bio: editingHighBoard.bio,
          display_order: Number(editingHighBoard.display_order) || 0,
          image_url: img,
        })
        .eq('id', editingHighBoard.id);

      if (updateError) throw updateError;

      setUploadProgress(100);
      setTimeout(() => {
        setIsEditingHighBoard(false);
        setEditingHighBoard(null);
        fetchHighBoardMembers();
        setLoading(false);
        setUploadProgress(0);
      }, 500);
    } catch (err) {
      setLoading(false);
      alert(err.message);
    }
  };

  const deleteHighBoardMember = async (id) => {
    if (confirm("Erase high board member?")) {
      await supabase.from('high_board').delete().eq('id', id);
      fetchHighBoardMembers();
    }
  };

  const updateEventDocumentation = (updater) => {
    const updateDraft = isEditingEvent ? setEditingEvent : setNewEvent;
    updateDraft((current) => {
      const documentation = updater(current.documentation || []);
      return {
        ...current,
        documentation,
        full_description: serializeEventReport(documentation),
      };
    });
  };

  const updateDocumentationBlock = (blockIndex, updater) => {
    updateEventDocumentation((blocks) => blocks.map((block, index) => (
      index === blockIndex ? updater(block) : block
    )));
  };

  const addEventDocumentationBlock = (type) => {
    updateEventDocumentation((blocks) => {
      const baseBlocks = blocks.length === 1
        && blocks[0].type === 'paragraph'
        && !blocks[0].text.trim()
        ? []
        : blocks;

      if (type === 'facts' && blocks[blocks.length - 1]?.type === 'facts') {
        return blocks.map((block, index) => (
          index === blocks.length - 1
            ? { ...block, items: [...block.items, { label: '', value: '' }] }
            : block
        ));
      }

      if (type === 'facts') {
        return [...baseBlocks, { type: 'facts', items: [{ label: '', value: '' }] }];
      }
      if (type === 'section') {
        return [
          ...baseBlocks,
          { type: 'heading', text: 'New section' },
          { type: 'paragraph', text: '' },
        ];
      }
      if (type === 'list') {
        return [...baseBlocks, { type: 'list', items: [''] }];
      }
      return [...baseBlocks, { type: 'paragraph', text: '' }];
    });
  };

  const removeEventDocumentationBlock = (blockIndex) => {
    updateEventDocumentation((blocks) => (
      blocks.length > 1 ? blocks.filter((_, index) => index !== blockIndex) : blocks
    ));
  };

  const deleteEvent = async (id) => { if(confirm("Erase event?")) { await supabase.from('events').delete().eq('id', id); fetchEvents(); } };

  const addEvent = async (e) => {
    e.preventDefault();
    try {
      setLoading(true); setUploadProgress(10);
      let imageUrl = '';
      if (newEvent.imageFile) {
        imageUrl = await uploadImage(newEvent.imageFile, 'event-images', 'cover');
      }
      setUploadProgress(40);

      let galleryUrls = [];
      if (newEvent.category === 'PAST_EVENT' && newEvent.galleryFiles.length > 0) {
        const total = newEvent.galleryFiles.length;
        for (let i = 0; i < total; i++) {
          galleryUrls.push(await uploadImage(newEvent.galleryFiles[i], 'event-images', `${i}_gallery`));
          setUploadProgress(40 + ((i+1)/total * 50));
        }
      }

      await supabase.from('events').insert([{
        title: newEvent.title, date: newEvent.date, location: newEvent.location, description: newEvent.description,
        full_description: serializeEventReport(newEvent.documentation), category: newEvent.category, external_link: newEvent.external_link,
        image_url: imageUrl, gallery: galleryUrls
      }]);
      setUploadProgress(100);
      setTimeout(() => { setIsAddingEvent(false); setNewEvent(createEventDraft()); fetchEvents(); setLoading(false); setUploadProgress(0); }, 500);
    } catch (err) { setLoading(false); alert(err.message); }
  };

  const updateEvent = async (e) => {
    e.preventDefault();
    try {
      setLoading(true); setUploadProgress(20);
      let img = editingEvent.image_url;
      if (editingEvent.imageFile) {
        img = await uploadImage(editingEvent.imageFile, 'event-images', 'update');
      }
      
      let gal = editingEvent.category === 'PAST_EVENT'
        ? [...(editingEvent.gallery || [])]
        : [];
      if (editingEvent.category === 'PAST_EVENT' && editingEvent.galleryFiles.length > 0) {
        const total = editingEvent.galleryFiles.length;
        for (let i = 0; i < total; i++) {
          gal.push(await uploadImage(editingEvent.galleryFiles[i], 'event-images', `${i}_gallery_update`));
          setUploadProgress(50 + ((i+1)/total * 40));
        }
      }

      await supabase.from('events').update({
        title: editingEvent.title, date: editingEvent.date, location: editingEvent.location, description: editingEvent.description,
        full_description: serializeEventReport(editingEvent.documentation), category: editingEvent.category, external_link: editingEvent.external_link,
        image_url: img, gallery: gal
      }).eq('id', editingEvent.id);
      
      setUploadProgress(100);
      setTimeout(() => { setIsEditingEvent(false); fetchEvents(); setLoading(false); }, 500);
    } catch (err) { setLoading(false); alert(err.message); }
  };

  const eventDocumentation = (isEditingEvent ? editingEvent : newEvent)?.documentation || [];

  return (
    <div className="admin-page">
      <>
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-12">
          <div className="flex flex-col gap-2">
           <div className="flex items-center gap-3 text-primary"><LayoutDashboard size={20} /><span className="text-[10px] font-black tracking-[0.4em] uppercase">Admin Dashboard</span></div>
             <h1 className="text-4xl font-black uppercase tracking-tighter">Command <span className="text-primary">Center</span></h1>
           <p className="max-w-2xl text-sm text-white/35 leading-relaxed">
             Manage applications, events, members, messages, and site contact details from one place.
           </p>
          </div>
          <div className="flex flex-wrap gap-4">
           {activeTab === 'applications' && (
             <>
               <button onClick={openLiveSpreadsheet} className="admin-action-btn secondary"><ExternalLink size={14} /> Open Live Spreadsheet</button>
             </>
           )}
           {activeTab === 'best_members' && <button onClick={() => setIsAddingMember(true)} className="admin-action-btn"><Plus size={14} /> Add Best Member</button>}
           {activeTab === 'high_board' && <button onClick={() => setIsAddingHighBoard(true)} className="admin-action-btn"><Plus size={14} /> Add High Board Member</button>}
           {activeTab === 'site_cards' && <button onClick={() => addSiteCard('officers')} className="admin-action-btn"><Plus size={14} /> Add Site Card</button>}
           {activeTab === 'events' && <button onClick={() => setIsAddingEvent(true)} className="admin-action-btn"><Plus size={14} /> Add Event</button>}
           <button onClick={() => { fetchApplications(); fetchBestMembers(); fetchHighBoardMembers(); fetchEvents(); fetchSuggestions(); fetchSettings(); }} className="admin-action-btn secondary"><RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Refresh Data</button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-4 mb-10">
         {dashboardStats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div key={stat.label} className="admin-stat-card flex items-center justify-between gap-4">
             <div>
              <p className="text-[10px] font-black text-white/40 uppercase tracking-widest mb-3">{stat.label}</p>
              <h2 className="text-4xl font-black">{stat.value}</h2>
             </div>
             <Icon className={stat.tone} size={20} />
            </div>
          );
         })}

         <div className="admin-stat-card xl:col-span-1 md:col-span-2 flex items-center justify-between gap-4">
          <div>
            <p className="text-[10px] font-black text-white/40 uppercase tracking-widest mb-3">Recruitment</p>
            <h3 className={`text-lg font-bold uppercase ${isFormOpen ? 'text-primary' : 'text-red-500'}`}>{isFormOpen ? 'Portal Active' : 'Portal Locked'}</h3>
          </div>
          <button onClick={toggleForm} className={`px-6 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${isFormOpen ? 'bg-red-500/10 text-red-500 hover:bg-red-500 hover:text-white' : 'bg-primary/10 text-primary hover:bg-primary hover:text-white'}`}>
            {isFormOpen ? 'Lock' : 'Open'}
          </button>
         </div>
        </div>

          <div className="flex flex-wrap gap-4 mb-10 p-2 bg-white/[0.02] border border-white/5 rounded-2xl w-fit">
            {['applications', 'best_members', 'high_board', 'site_cards', 'events', 'suggestions', 'settings'].map(tab => (
           <button key={tab} onClick={() => setActiveTab(tab)} className={`px-8 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${activeTab === tab ? 'bg-primary text-white shadow-xl shadow-primary/20' : 'text-white/30 hover:text-white'}`}>
             {tabMeta[tab].label}
             </button>
           ))}
        </div>

        <p className="text-white/35 text-sm mb-8 max-w-2xl">
         {tabMeta[activeTab].description}
        </p>

        {activeTab === 'applications' ? (
           <div className="admin-card">
            <div className="flex items-center justify-between gap-4 mb-8">
              <div>
                <p className="text-[10px] font-black uppercase tracking-[0.3em] text-white/30 mb-2">Join Requests</p>
                <h2 className="text-2xl md:text-3xl font-black uppercase">{applications.length} Applications</h2>
              </div>
              <div className="text-right">
                <p className="text-[10px] uppercase tracking-[0.3em] text-white/25 mb-2">Recruitment</p>
                <span className={`text-sm font-black uppercase ${isFormOpen ? 'text-primary' : 'text-red-500'}`}>{isFormOpen ? 'Active' : 'Locked'}</span>
                {liveSheetUrl ? (
                  <button onClick={openLiveSpreadsheet} className="block mt-3 text-[10px] uppercase tracking-[0.3em] text-primary hover:text-white transition-colors">Open Sheet</button>
                ) : (
                  <span className="block mt-3 text-[10px] uppercase tracking-[0.3em] text-yellow-500/70">No live sheet URL set</span>
                )}
              </div>
            </div>
                 <div className="admin-table-container"><table className="admin-table"><thead><tr><th>Identity</th><th>Contact</th><th>Position</th><th>Status</th><th>Credentials</th><th>Actions</th></tr></thead><tbody>{applications.map(app=>(<tr key={app.id}><td><div className="font-bold text-white uppercase">{app.first_name} {app.last_name}</div></td><td><div className="text-[10px] opacity-40 mb-1">{app.email}</div><div className="text-[10px] text-primary tracking-widest font-black">{app.phone}</div></td><td><span className="admin-badge badge-accepted">{app.position}</span></td><td><div className="flex flex-col gap-2 min-w-[150px]"><select value={app.status || 'pending'} onChange={(e) => updateApplicantField(app.id, { status: e.target.value })} disabled={updatingApplicantId === app.id} className="admin-inline-select"><option value="pending">Pending</option><option value="accepted">Accepted</option><option value="rejected">Rejected</option></select><select value={app.email_sent ? 'sent' : 'not_sent'} onChange={(e) => updateApplicantField(app.id, { email_sent: e.target.value === 'sent' })} disabled={updatingApplicantId === app.id} className="admin-inline-select"><option value="not_sent">Email not sent</option><option value="sent">Email sent</option></select></div></td><td className="text-xs uppercase opacity-30">{app.faculty} / YEAR_{app.year_of_study}</td><td><div className="flex flex-wrap gap-2"><button onClick={() => openApplicantReview(app)} className="text-primary hover:text-white flex items-center gap-2 text-[10px] font-black uppercase px-3 py-2 rounded-lg bg-white/5 hover:bg-primary/10 transition-colors"><Eye size={12}/> Review</button><a href={app.cv_url} target="_blank" rel="noreferrer" className="text-primary hover:text-white flex items-center gap-2 text-[10px] font-black uppercase px-3 py-2 rounded-lg bg-white/5 hover:bg-white/10 transition-colors"><span className="border-b border-primary/20">CV</span><ExternalLink size={12}/></a></div></td></tr>))}</tbody></table></div>
           </div>
        ) : activeTab === 'suggestions' ? (
           <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {suggestions.map(s => (
                <div key={s.id} className="admin-card group !bg-white/[0.02]">
                   <div className="flex items-start gap-4">
                      <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary flex-shrink-0"><MessageSquare size={18}/></div>
                      <div className="flex-grow">
                         <div className="flex justify-between items-center mb-4">
                            <span className="text-[9px] font-black text-white/20 uppercase tracking-widest">{new Date(s.created_at).toLocaleString()}</span>
                            <button onClick={() => deleteSuggestion(s.id)} className="p-2 text-white/10 hover:text-red-500 transition-colors"><Trash2 size={14}/></button>
                         </div>
                         <p className="text-sm text-white/60 leading-relaxed italic">"{s.content}"</p>
                      </div>
                   </div>
                </div>
              ))}
              {suggestions.length === 0 && <div className="col-span-full py-20 text-center opacity-10 uppercase font-black text-[10px] tracking-[1em]">No Incoming Intel...</div>}
           </div>
        ) : activeTab === 'best_members' ? (
           <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {bestMembers.map(m => (
                <div key={m.id} className="admin-card group">
                   <div className="flex items-center gap-4">
                      <img src={m.image_url} className="w-16 h-16 rounded-xl object-cover object-top border border-white/10" />
                      <div className="flex-grow"><h4 className="font-bold text-white uppercase tracking-tighter">{m.name}</h4><p className="text-[10px] text-primary/60 font-black uppercase">{m.role}</p></div>
                      <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-all"><button onClick={() => { setEditingMember({...m, imageFile: null}); setIsEditingMember(true); }} className="p-3 bg-white/5 rounded-lg text-white hover:bg-primary"><Edit size={14}/></button><button onClick={() => deleteMember(m.id)} className="p-3 bg-red-500/10 text-red-500 rounded-lg hover:bg-red-500 hover:text-white transition-all"><Trash2 size={14}/></button></div>
                   </div>
                </div>
              ))}
           </div>
            ) : activeTab === 'high_board' ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {highBoardMembers.map(m => (
                 <div key={m.id} className="admin-card group">
                   <div className="flex items-center gap-4">
                     <img src={m.image_url} className="w-16 h-16 rounded-xl object-cover object-top border border-white/10" />
                     <div className="flex-grow">
                      <h4 className="font-bold text-white uppercase tracking-tighter">{m.name}</h4>
                      <p className="text-[10px] text-primary/60 font-black uppercase">{m.role}</p>
                      <p className="text-[10px] text-white/30 mt-1">ORDER: {m.display_order ?? 0}</p>
                     </div>
                     <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-all"><button onClick={() => { setEditingHighBoard({...m, imageFile: null}); setIsEditingHighBoard(true); }} className="p-3 bg-white/5 rounded-lg text-white hover:bg-primary"><Edit size={14}/></button><button onClick={() => deleteHighBoardMember(m.id)} className="p-3 bg-red-500/10 text-red-500 rounded-lg hover:bg-red-500 hover:text-white transition-all"><Trash2 size={14}/></button></div>
                   </div>
                 </div>
                ))}
              </div>
        ) : activeTab === 'site_cards' ? (
           <div className="space-y-10">
             {[
               ['officers', 'High Command'],
               ['counselor', 'Counselor'],
               ['committees', 'Committees'],
             ].map(([type, label]) => {
               const cards = type === 'counselor' ? (siteCards.counselor ? [siteCards.counselor] : []) : siteCards[type] || [];
               return (
                 <div key={type} className="admin-card">
                   <div className="flex items-center justify-between gap-4 mb-6">
                     <h3 className="text-2xl font-black uppercase">{label}</h3>
                     {type !== 'counselor' && <button onClick={() => addSiteCard(type)} className="admin-action-btn secondary"><Plus size={14} /> Add</button>}
                   </div>
                   <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                     {cards.map(card => (
                       <div key={card.id} className="flex items-center gap-4 rounded-xl border border-white/5 bg-white/[0.02] p-4 group">
                         {card.image_url ? <img src={card.image_url} alt="" className="w-14 h-14 rounded-lg object-cover object-top border border-white/10" /> : <div className="w-14 h-14 rounded-lg bg-primary/10 border border-primary/20" />}
                         <div className="min-w-0 flex-grow">
                           <h4 className="font-bold text-white uppercase truncate">{card.name || 'Unnamed card'}</h4>
                           <p className="text-[10px] text-primary/60 font-black uppercase truncate">{card.role || card.position || 'No position'}</p>
                         </div>
                         <div className="flex gap-2">
                           <button onClick={() => editSiteCard(type, card)} className="p-2 bg-white/5 rounded-lg text-white hover:bg-primary"><Edit size={13} /></button>
                           <button onClick={() => deleteSiteCard(type, card.id)} className="p-2 bg-red-500/10 text-red-500 rounded-lg hover:bg-red-500 hover:text-white"><Trash2 size={13} /></button>
                         </div>
                       </div>
                     ))}
                     {cards.length === 0 && <p className="text-white/30 text-sm">No cards configured.</p>}
                   </div>
                 </div>
               );
             })}
           </div>
        ) : activeTab === 'settings' ? (
           <div className="space-y-6">
           <div className="admin-card max-w-2xl">
              <div className="flex items-center gap-3 mb-8 text-primary">
                 <Settings size={24} />
                <h3 className="text-2xl font-black uppercase">Contact Details</h3>
              </div>
              <form onSubmit={saveWebsiteSettings} className="space-y-6">
                 <div>
                    <label className="field-label">Contact Phone</label>
                    <input type="text" required value={websiteSettings.phone} onChange={e => setWebsiteSettings({...websiteSettings, phone: e.target.value})} className="login-field" />
                 </div>
                 <div>
                    <label className="field-label">Contact Email</label>
                    <input type="text" required value={websiteSettings.email} onChange={e => setWebsiteSettings({...websiteSettings, email: e.target.value})} className="login-field" />
                 </div>
                 <div>
                    <label className="field-label">Facebook Link</label>
                    <input type="url" required value={websiteSettings.facebook} onChange={e => setWebsiteSettings({...websiteSettings, facebook: e.target.value})} className="login-field" />
                 </div>
                 <div>
                    <label className="field-label">Instagram Link</label>
                    <input type="url" required value={websiteSettings.instagram} onChange={e => setWebsiteSettings({...websiteSettings, instagram: e.target.value})} className="login-field" />
                 </div>
                 <div>
                    <label className="field-label">LinkedIn Link</label>
                    <input type="url" required value={websiteSettings.linkedin} onChange={e => setWebsiteSettings({...websiteSettings, linkedin: e.target.value})} className="login-field" />
                 </div>
                  <div>
                    <label className="field-label">Live Spreadsheet URL</label>
                    <input type="url" placeholder="https://docs.google.com/spreadsheets/d/.../edit" value={liveSheetUrl} onChange={e => setLiveSheetUrl(e.target.value)} className="login-field" />
                  </div>
                  <button type="submit" disabled={isSavingSettings} className="admin-action-btn w-full justify-center py-4 mt-6">
                    {isSavingSettings ? 'Saving...' : 'Save Changes'}
                 </button>
              </form>
           </div>
           </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
             {events.map(ev => (
                <div key={ev.id} className="admin-card group flex gap-6 items-start">
                   <img src={ev.image_url} className="w-40 h-40 rounded-2xl object-cover border border-white/10" />
                   <div className="flex-grow">
                      <div className="flex justify-between items-start"><h4 className="text-xl font-bold text-white uppercase tracking-tighter">{ev.title}</h4><div className="flex gap-2"><button onClick={() => { setEditingEvent({...ev, documentation: getEventDocumentation(ev.full_description), galleryFiles: []}); setIsEditingEvent(true); }} className="p-2 bg-white/5 hover:bg-primary rounded text-white"><Edit size={12}/></button><button onClick={() => deleteEvent(ev.id)} className="p-2 bg-white/5 hover:bg-red-500 rounded text-white"><Trash2 size={12}/></button></div></div>
                      <p className="text-[10px] text-primary font-bold uppercase tracking-[0.3em] my-4">{ev.date} // {ev.location}</p>
                      <p className="text-sm text-white/30 line-clamp-2 leading-relaxed">{ev.description}</p>
                   </div>
                </div>
             ))}
          </div>
          )}

        <AnimatePresence>
          {selectedApplicant && applicantDraft && (
            <div className="admin-login-overlay px-4">
              <motion.div initial={{ scale: 0.95, opacity: 0, y: 12 }} animate={{ scale: 1, opacity: 1, y: 0 }} exit={{ scale: 0.95, opacity: 0, y: 12 }} className="login-card large max-h-[90vh] overflow-y-auto">
                <div className="flex items-start justify-between gap-4 mb-8">
                  <div>
                    <p className="text-[9px] font-black uppercase tracking-[0.5em] text-primary/60 mb-2">Applicant Review</p>
                    <h3 className="text-2xl md:text-3xl font-black uppercase tracking-tight text-white">{selectedApplicant.first_name} {selectedApplicant.last_name}</h3>
                    <p className="text-xs text-white/30 uppercase tracking-[0.3em] mt-2">{selectedApplicant.position} // {selectedApplicant.faculty}</p>
                  </div>
                  <button onClick={() => setSelectedApplicant(null)} className="text-3xl text-white/10 hover:text-white">&times;</button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
                  {[
                    ['Email', selectedApplicant.email],
                    ['Phone', selectedApplicant.phone],
                    ['University ID', selectedApplicant.university_id],
                    ['Year of Study', selectedApplicant.year_of_study],
                    ['Faculty', selectedApplicant.faculty],
                    ['Status', selectedApplicant.status],
                    ['LinkedIn', selectedApplicant.linkedin || 'N/A'],
                    ['CV', selectedApplicant.cv_url || 'N/A'],
                  ].map(([label, value]) => (
                    <div key={label} className="bg-white/[0.03] border border-white/5 rounded-2xl p-4">
                      <p className="text-[9px] uppercase tracking-[0.35em] text-white/25 mb-2">{label}</p>
                      {label === 'CV' && value !== 'N/A' ? (
                        <a href={value} target="_blank" rel="noreferrer" className="text-primary text-sm break-all hover:underline">Open CV</a>
                      ) : label === 'LinkedIn' && value !== 'N/A' ? (
                        <a href={value} target="_blank" rel="noreferrer" className="text-primary text-sm break-all hover:underline">{value}</a>
                      ) : (
                        <p className="text-sm text-white/70 break-words">{value || '—'}</p>
                      )}
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
                  <div className="bg-white/[0.03] border border-white/5 rounded-2xl p-4">
                    <label className="field-label !mb-2">Decision</label>
                    <select
                      value={applicantDraft.status}
                      onChange={(e) => setApplicantDraft(prev => ({ ...prev, status: e.target.value }))}
                      className="login-field"
                    >
                      <option value="pending">Pending</option>
                      <option value="accepted">Accepted</option>
                      <option value="rejected">Rejected</option>
                    </select>
                  </div>
                  <div className="bg-white/[0.03] border border-white/5 rounded-2xl p-4">
                    <label className="field-label !mb-2">Email Tracking</label>
                    <select
                      value={applicantDraft.email_sent ? 'sent' : 'not_sent'}
                      onChange={(e) => setApplicantDraft(prev => ({ ...prev, email_sent: e.target.value === 'sent' }))}
                      className="login-field"
                    >
                      <option value="not_sent">Not sent</option>
                      <option value="sent">Sent</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-4 mb-8">
                  {[
                    ['Non-ERU Info', selectedApplicant.non_eru_info],
                    ['Why Join', selectedApplicant.why_join],
                    ['Why This Position', selectedApplicant.why_position],
                    ['Previous Activities', selectedApplicant.previous_activities],
                    ['Comments', selectedApplicant.comments],
                  ].map(([label, value]) => (
                    <div key={label} className="bg-white/[0.02] border border-white/5 rounded-2xl p-4">
                      <p className="text-[9px] uppercase tracking-[0.35em] text-white/25 mb-3">{label}</p>
                      <p className="text-sm text-white/65 leading-relaxed whitespace-pre-wrap">{value || '—'}</p>
                    </div>
                  ))}
                </div>

                <div className="flex flex-col sm:flex-row gap-3 justify-end">
                  <button
                    onClick={() => navigator.clipboard.writeText(JSON.stringify(selectedApplicant, null, 2))}
                    className="admin-action-btn secondary justify-center"
                  >
                    Copy Applicant JSON
                  </button>
                  <button
                    onClick={saveApplicantReview}
                    disabled={isSavingApplicant}
                    className="admin-action-btn justify-center"
                  >
                    {isSavingApplicant ? 'Saving...' : 'Save Review'}
                  </button>
                  {selectedApplicant.cv_url && (
                    <a href={selectedApplicant.cv_url} target="_blank" rel="noreferrer" className="admin-action-btn justify-center">
                      Open CV
                    </a>
                  )}
                </div>
              </motion.div>
            </div>
          )}

           {editingSiteCard && (
              <div className="admin-login-overlay px-4">
                <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="login-card large">
                  <div className="flex items-center gap-4 mb-10 text-primary">
                    <Image size={32} />
                    <div className="flex-grow"><h3 className="text-2xl font-black uppercase">Site Card Editor</h3><p className="text-[10px] text-white/20 uppercase tracking-[0.5em]">{siteCardType}</p></div>
                    <button onClick={() => { setEditingSiteCard(null); setSiteCardType(null); }} className="text-3xl text-white/10 hover:text-white">&times;</button>
                  </div>
                  <form onSubmit={updateSiteCard} className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div><label className="field-label">Name</label><input required value={editingSiteCard.name || ''} onChange={e => setEditingSiteCard({ ...editingSiteCard, name: e.target.value })} className="login-field" /></div>
                      <div><label className="field-label">Position / Role</label><input required value={editingSiteCard.role || editingSiteCard.position || ''} onChange={e => setEditingSiteCard({ ...editingSiteCard, ...(siteCardType === 'counselor' ? { position: e.target.value } : { role: e.target.value }) })} className="login-field" /></div>
                      {siteCardType === 'committees' && <div className="md:col-span-2"><label className="field-label">Summary</label><textarea value={editingSiteCard.summary || ''} onChange={e => setEditingSiteCard({ ...editingSiteCard, summary: e.target.value })} className="login-field h-24 pt-4" /></div>}
                      <div className="md:col-span-2">
                        <label className="field-label">Photo</label>
                        <div className="relative h-24 bg-white/[0.02] border border-white/5 border-dashed rounded-xl flex items-center justify-center overflow-hidden">
                          <input type="file" accept="image/*" onChange={e => openImageCropper(e.target.files[0], file => setEditingSiteCard({ ...editingSiteCard, imageFile: file }), siteCardType === 'counselor' ? 4 / 5 : siteCardType === 'officers' ? 3 / 4 : 1)} className="absolute inset-0 opacity-0 cursor-pointer z-20" />
                          <p className="text-[10px] font-black text-white/20 uppercase">{editingSiteCard.imageFile?.name || 'Choose Image'}</p>
                        </div>
                      </div>
                    </div>
                    <button type="submit" disabled={isSavingSiteCards} className="admin-action-btn w-full justify-center py-5">{isSavingSiteCards ? 'Saving...' : 'Save Site Card'}</button>
                  </form>
                </motion.div>
              </div>
           )}

           {(isAddingMember || isEditingMember) && (
              <div className="admin-login-overlay px-4">
                 <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="login-card large">
                    <div className="flex items-center gap-4 mb-10 text-primary"><Award size={32}/><div className="flex-grow"><h3 className="text-2xl font-black uppercase">Elite Intelligence</h3><p className="text-[10px] text-white/20 uppercase tracking-[0.5em]">Operative Registry</p></div><button onClick={() => { setIsAddingMember(false); setIsEditingMember(false); }} className="text-3xl text-white/10 hover:text-white">&times;</button></div>
                    {loading && ( <div className="mb-8"><div className="flex justify-between text-[10px] font-black uppercase mb-3 text-primary"><span>Synching Neural Link...</span><span>{Math.round(uploadProgress)}%</span></div><div className="progress-wrap"><div className="progress-fill" style={{ width: `${uploadProgress}%` }} /></div></div> )}
                    <form onSubmit={isEditingMember ? updateBestMember : addBestMember} className="space-y-8">
                       <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                          <div><label className="field-label">Full Cyber Identity</label><input type="text" required placeholder="Full Name" value={isEditingMember ? editingMember.name : newMember.name} onChange={e => isEditingMember ? setEditingMember({...editingMember, name: e.target.value}) : setNewMember({...newMember, name: e.target.value})} className="login-field" /></div>
                          <div><label className="field-label">Operational Role</label><input type="text" required placeholder="Role" value={isEditingMember ? editingMember.role : newMember.role} onChange={e => isEditingMember ? setEditingMember({...editingMember, role: e.target.value}) : setNewMember({...newMember, role: e.target.value})} className="login-field" /></div>
                          <div><label className="field-label">Unit Designation</label><input type="text" required placeholder="Unit Code" value={isEditingMember ? editingMember.unit : newMember.unit} onChange={e => isEditingMember ? setEditingMember({...editingMember, unit: e.target.value}) : setNewMember({...newMember, unit: e.target.value})} className="login-field" /></div>
                          <div><label className="field-label">Rank Level</label><input type="text" required placeholder="Rank" value={isEditingMember ? editingMember.rank : newMember.rank} onChange={e => isEditingMember ? setEditingMember({...editingMember, rank: e.target.value}) : setNewMember({...newMember, rank: e.target.value})} className="login-field" /></div>
                          <div className="md:col-span-2"><label className="field-label">Identity Visual (Photo)</label><div className="relative h-24 bg-white/[0.02] border border-white/5 border-dashed rounded-xl flex items-center justify-center overflow-hidden"><input type="file" accept="image/*" onChange={e => openImageCropper(e.target.files[0], file => isEditingMember ? setEditingMember({...editingMember, imageFile: file}) : setNewMember({...newMember, imageFile: file}), 1)} className="absolute inset-0 opacity-0 cursor-pointer z-20" /><div className="text-center"><Image size={24} className="mx-auto mb-1 text-primary/40"/><p className="text-[10px] font-black text-white/20 uppercase">{(isEditingMember ? editingMember.imageFile?.name : newMember.imageFile?.name) || 'Choose Image'}</p></div></div></div>
                       </div>
                       <button type="submit" className="admin-action-btn w-full justify-center py-5">{loading ? 'Transmitting...' : 'Register Operative'}</button>
                    </form>
                 </motion.div>
              </div>
           )}

           {(isAddingEvent || isEditingEvent) && (
              <div className="admin-login-overlay px-4">
                 <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="login-card large max-h-[90vh] overflow-y-auto">
                    <div className="flex items-center gap-4 mb-10 text-primary"><Zap size={32}/><div className="flex-grow"><h3 className="text-2xl font-black uppercase tracking-tighter">Mission Command</h3><p className="text-[10px] text-white/20 uppercase tracking-[0.5em]">Authentication Protocol</p></div><button onClick={() => { setIsAddingEvent(false); setIsEditingEvent(false); }} className="text-3xl text-white/10 hover:text-white">&times;</button></div>
                    {loading && ( <div className="mb-8"><div className="flex justify-between text-[10px] font-black uppercase mb-3 text-primary"><span>Syncing Neural Link...</span><span>{Math.round(uploadProgress)}%</span></div><div className="progress-wrap"><div className="progress-fill" style={{ width: `${uploadProgress}%` }} /></div></div> )}
                    <form onSubmit={isEditingEvent ? updateEvent : addEvent} className="space-y-8">
                       <div className="bg-primary/5 border border-primary/20 p-8 rounded-2xl mb-10">
                          <label className="field-label !mb-4">Mission Operational Status</label>
                          <select required value={isEditingEvent ? editingEvent.category : newEvent.category} onChange={e => isEditingEvent ? setEditingEvent({...editingEvent, category: e.target.value}) : setNewEvent({...newEvent, category: e.target.value})} className="login-field bg-black text-primary font-black uppercase border-primary/30"><option value="PAST_EVENT">PAST_MISSION (Archives)</option><option value="UPCOMING_ANNOUNCEMENT">UPCOMING_OPERATION (Upcoming)</option></select>
                       </div>
                       <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                          <div className="md:col-span-2"><label className="field-label">Title</label><input type="text" required value={isEditingEvent ? editingEvent.title : newEvent.title} onChange={e => isEditingEvent ? setEditingEvent({...editingEvent, title: e.target.value}) : setNewEvent({...newEvent, title: e.target.value})} className="login-field"/></div>
                          {(isEditingEvent ? editingEvent.category : newEvent.category) === 'UPCOMING_ANNOUNCEMENT' && (
                            <div className="md:col-span-2">
                              <label className="field-label">Registration Link (Optional)</label>
                              <div className="relative">
                                <LinkIcon size={16} className="absolute left-6 top-1/2 -translate-y-1/2 text-primary/40" />
                                <input
                                  type="url"
                                  placeholder="Leave blank until the registration link is ready"
                                  value={isEditingEvent ? (editingEvent.external_link || '') : newEvent.external_link}
                                  onChange={e => isEditingEvent
                                    ? setEditingEvent({ ...editingEvent, external_link: e.target.value })
                                    : setNewEvent({ ...newEvent, external_link: e.target.value })}
                                  className="login-field !pl-14"
                                />
                              </div>
                              <p className="mt-2 text-xs text-white/40">
                                Leave this empty if there is no link yet. Add a valid URL when registration opens.
                              </p>
                            </div>
                          )}
                          <div><label className="field-label">Date (used for ordering)</label><input type={isEditingEvent ? 'text' : 'date'} placeholder={isEditingEvent ? 'YYYY-MM-DD' : undefined} required value={isEditingEvent ? editingEvent.date : newEvent.date} onChange={e => isEditingEvent ? setEditingEvent({...editingEvent, date: e.target.value}) : setNewEvent({...newEvent, date: e.target.value})} className="login-field"/></div>
                          <div><label className="field-label">Location</label><input type="text" required value={isEditingEvent ? editingEvent.location : newEvent.location} onChange={e => isEditingEvent ? setEditingEvent({...editingEvent, location: e.target.value}) : setNewEvent({...newEvent, location: e.target.value})} className="login-field"/></div>
                          <div className="md:col-span-2"><label className="field-label">Cover Image</label><div className="relative h-24 bg-white/[0.02] border border-white/5 border-dashed rounded-xl flex items-center justify-center overflow-hidden"><input type="file" accept="image/*" onChange={e => openImageCropper(e.target.files[0], file => isEditingEvent ? setEditingEvent({...editingEvent, imageFile: file}) : setNewEvent({...newEvent, imageFile: file}), 16 / 9)} className="absolute inset-0 opacity-0 cursor-pointer z-20" /><div className="text-center"><Image size={24} className="mx-auto mb-1 text-primary/40"/><p className="text-[10px] font-black text-white/20 uppercase">{(isEditingEvent ? editingEvent.imageFile?.name : newEvent.imageFile?.name) || 'Choose Cover Image'}</p></div></div></div>
                          {(isEditingEvent ? editingEvent.category : newEvent.category) === 'PAST_EVENT' && (
                            <div className="md:col-span-2">
                              <label className="field-label">Gallery Images (Optional)</label>
                              <div className="relative h-24 bg-white/[0.02] border border-white/5 border-dashed rounded-xl flex items-center justify-center overflow-hidden">
                                <input
                                  type="file"
                                  accept="image/*"
                                  multiple
                                  onChange={e => {
                                    const files = Array.from(e.target.files || []);
                                    const update = isEditingEvent ? setEditingEvent : setNewEvent;
                                    update(current => ({ ...current, galleryFiles: [] }));
                                    queueImageCrops(
                                      files,
                                      file => update(current => ({ ...current, galleryFiles: [...(current.galleryFiles || []), file] })),
                                      4 / 3,
                                    );
                                  }}
                                  className="absolute inset-0 opacity-0 cursor-pointer z-20"
                                />
                                <div className="text-center">
                                  <Paperclip size={24} className="mx-auto mb-1 text-primary/40" />
                                  <p className="text-[10px] font-black text-white/20 uppercase">
                                    {(isEditingEvent ? editingEvent.galleryFiles?.length : newEvent.galleryFiles?.length)
                                      ? `${(isEditingEvent ? editingEvent.galleryFiles.length : newEvent.galleryFiles.length)} File(s) Selected`
                                      : 'Choose Gallery Images'}
                                  </p>
                                </div>
                              </div>
                            </div>
                          )}
                          <div className="md:col-span-2"><label className="field-label">Brief Info</label><textarea required value={isEditingEvent ? editingEvent.description : newEvent.description} onChange={e => isEditingEvent ? setEditingEvent({...editingEvent, description: e.target.value}) : setNewEvent({...newEvent, description: e.target.value})} className="login-field h-24 pt-4" /></div>
                          <div className="md:col-span-2 rounded-2xl border border-white/10 bg-white/[0.02] p-5 sm:p-6">
                            <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                              <div>
                                <label className="field-label">Event Documentation</label>
                                <p className="max-w-2xl text-xs leading-relaxed text-white/45">
                                  Edit the details shown on the event page. Add facts, section headings, paragraphs, or bullet lists; existing report content is loaded here for editing.
                                </p>
                              </div>
                              <div className="flex flex-wrap gap-2">
                                {[
                                  ['facts', 'Add fact'],
                                  ['section', 'Add section'],
                                  ['paragraph', 'Add paragraph'],
                                  ['list', 'Add bullet list'],
                                ].map(([type, label]) => (
                                  <button
                                    key={type}
                                    type="button"
                                    onClick={() => addEventDocumentationBlock(type)}
                                    className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-primary/20 bg-primary/[0.06] px-3 py-2 text-[9px] font-black uppercase tracking-wider text-primary transition hover:bg-primary/15"
                                  >
                                    <Plus size={12} /> {label}
                                  </button>
                                ))}
                              </div>
                            </div>

                            <div className="space-y-4">
                              {eventDocumentation.map((block, blockIndex) => (
                                <div key={`documentation-${blockIndex}`} className="rounded-xl border border-white/10 bg-black/20 p-4 sm:p-5">
                                  <div className="mb-4 flex items-center justify-between gap-4">
                                    <p className="text-[10px] font-black uppercase tracking-widest text-primary/80">
                                      {block.type === 'facts' ? 'Event facts' : block.type === 'heading' ? 'Section heading' : block.type === 'list' ? 'Bullet list' : 'Paragraph'}
                                    </p>
                                    <button
                                      type="button"
                                      disabled={eventDocumentation.length === 1}
                                      onClick={() => removeEventDocumentationBlock(blockIndex)}
                                      aria-label={`Remove documentation block ${blockIndex + 1}`}
                                      className="inline-flex min-h-10 min-w-10 items-center justify-center rounded-lg text-white/40 transition hover:bg-red-500/10 hover:text-red-400 disabled:cursor-not-allowed disabled:opacity-30"
                                    >
                                      <Trash2 size={14} />
                                    </button>
                                  </div>

                                  {block.type === 'facts' && (
                                    <div className="space-y-3">
                                      {block.items.map((item, itemIndex) => (
                                        <div key={`fact-${itemIndex}`} className="grid grid-cols-1 items-end gap-3 sm:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)_auto]">
                                          <div>
                                            <label className="field-label">Label</label>
                                            <input
                                              type="text"
                                              required
                                              value={item.label}
                                              onChange={(event) => updateDocumentationBlock(blockIndex, (current) => ({
                                                ...current,
                                                items: current.items.map((fact, index) => index === itemIndex ? { ...fact, label: event.target.value } : fact),
                                              }))}
                                              placeholder="e.g. Attendees"
                                              className="login-field"
                                            />
                                          </div>
                                          <div>
                                            <label className="field-label">Information</label>
                                            <input
                                              type="text"
                                              required
                                              value={item.value}
                                              onChange={(event) => updateDocumentationBlock(blockIndex, (current) => ({
                                                ...current,
                                                items: current.items.map((fact, index) => index === itemIndex ? { ...fact, value: event.target.value } : fact),
                                              }))}
                                              placeholder="Enter event information"
                                              className="login-field"
                                            />
                                          </div>
                                          <button
                                            type="button"
                                            disabled={block.items.length === 1}
                                            onClick={() => updateDocumentationBlock(blockIndex, (current) => ({
                                              ...current,
                                              items: current.items.filter((_, index) => index !== itemIndex),
                                            }))}
                                            aria-label={`Remove fact ${itemIndex + 1}`}
                                            className="inline-flex min-h-10 min-w-10 items-center justify-center rounded-lg text-white/40 transition hover:bg-red-500/10 hover:text-red-400 disabled:cursor-not-allowed disabled:opacity-30"
                                          >
                                            <Trash2 size={14} />
                                          </button>
                                        </div>
                                      ))}
                                      <button
                                        type="button"
                                        onClick={() => updateDocumentationBlock(blockIndex, (current) => ({
                                          ...current,
                                          items: [...current.items, { label: '', value: '' }],
                                        }))}
                                        className="text-[9px] font-black uppercase tracking-widest text-primary hover:text-white"
                                      >
                                        + Add another fact
                                      </button>
                                    </div>
                                  )}

                                  {block.type === 'heading' && (
                                    <div>
                                      <label className="field-label">Section title</label>
                                      <input
                                        type="text"
                                        required
                                        value={block.text}
                                        onChange={(event) => updateDocumentationBlock(blockIndex, (current) => ({ ...current, text: event.target.value }))}
                                        placeholder="e.g. Planned Activities"
                                        className="login-field"
                                      />
                                    </div>
                                  )}

                                  {block.type === 'paragraph' && (
                                    <div>
                                      <label className="field-label">Text</label>
                                      <textarea
                                        required
                                        value={block.text}
                                        onChange={(event) => updateDocumentationBlock(blockIndex, (current) => ({ ...current, text: event.target.value }))}
                                        placeholder="Write event information"
                                        className="login-field min-h-28 pt-4"
                                      />
                                    </div>
                                  )}

                                  {block.type === 'list' && (
                                    <div className="space-y-3">
                                      {block.items.map((item, itemIndex) => (
                                        <div key={`list-item-${itemIndex}`} className="flex items-center gap-3">
                                          <input
                                            type="text"
                                            required
                                            value={item}
                                            onChange={(event) => updateDocumentationBlock(blockIndex, (current) => ({
                                              ...current,
                                              items: current.items.map((entry, index) => index === itemIndex ? event.target.value : entry),
                                            }))}
                                            placeholder="List item"
                                            className="login-field"
                                          />
                                          <button
                                            type="button"
                                            disabled={block.items.length === 1}
                                            onClick={() => updateDocumentationBlock(blockIndex, (current) => ({
                                              ...current,
                                              items: current.items.filter((_, index) => index !== itemIndex),
                                            }))}
                                            aria-label={`Remove list item ${itemIndex + 1}`}
                                            className="inline-flex min-h-10 min-w-10 items-center justify-center rounded-lg text-white/40 transition hover:bg-red-500/10 hover:text-red-400 disabled:cursor-not-allowed disabled:opacity-30"
                                          >
                                            <Trash2 size={14} />
                                          </button>
                                        </div>
                                      ))}
                                      <button
                                        type="button"
                                        onClick={() => updateDocumentationBlock(blockIndex, (current) => ({
                                          ...current,
                                          items: [...current.items, ''],
                                        }))}
                                        className="text-[9px] font-black uppercase tracking-widest text-primary hover:text-white"
                                      >
                                        + Add list item
                                      </button>
                                    </div>
                                  )}
                                </div>
                              ))}
                            </div>
                          </div>
                       </div>
                       <button type="submit" disabled={loading} className="admin-action-btn w-full justify-center py-5 text-sm">{loading ? 'Transmitting...' : 'Authorize Operation'}</button>
                    </form>
                 </motion.div>
              </div>
           )}

            {(isAddingHighBoard || isEditingHighBoard) && (
              <div className="admin-login-overlay px-4">
                <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="login-card large">
                  <div className="flex items-center gap-4 mb-10 text-primary"><Shield size={32}/><div className="flex-grow"><h3 className="text-2xl font-black uppercase">High Board Registry</h3><p className="text-[10px] text-white/20 uppercase tracking-[0.5em]">Leadership Layer</p></div><button onClick={() => { setIsAddingHighBoard(false); setIsEditingHighBoard(false); }} className="text-3xl text-white/10 hover:text-white">&times;</button></div>
                  {loading && ( <div className="mb-8"><div className="flex justify-between text-[10px] font-black uppercase mb-3 text-primary"><span>Syncing Leadership Node...</span><span>{Math.round(uploadProgress)}%</span></div><div className="progress-wrap"><div className="progress-fill" style={{ width: `${uploadProgress}%` }} /></div></div> )}
                  <form onSubmit={isEditingHighBoard ? updateHighBoardMember : addHighBoardMember} className="space-y-8">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                      <div><label className="field-label">Name</label><input type="text" required placeholder="Full Name" value={isEditingHighBoard ? editingHighBoard.name : newHighBoard.name} onChange={e => isEditingHighBoard ? setEditingHighBoard({...editingHighBoard, name: e.target.value}) : setNewHighBoard({...newHighBoard, name: e.target.value})} className="login-field" /></div>
                      <div><label className="field-label">Role</label><input type="text" required placeholder="Role" value={isEditingHighBoard ? editingHighBoard.role : newHighBoard.role} onChange={e => isEditingHighBoard ? setEditingHighBoard({...editingHighBoard, role: e.target.value}) : setNewHighBoard({...newHighBoard, role: e.target.value})} className="login-field" /></div>
                      <div><label className="field-label">Display Order</label><input type="number" required value={isEditingHighBoard ? (editingHighBoard.display_order ?? 0) : newHighBoard.display_order} onChange={e => isEditingHighBoard ? setEditingHighBoard({...editingHighBoard, display_order: e.target.value}) : setNewHighBoard({...newHighBoard, display_order: e.target.value})} className="login-field" /></div>
                      <div className="md:col-span-2"><label className="field-label">Bio</label><textarea placeholder="Short bio" value={isEditingHighBoard ? (editingHighBoard.bio || '') : newHighBoard.bio} onChange={e => isEditingHighBoard ? setEditingHighBoard({...editingHighBoard, bio: e.target.value}) : setNewHighBoard({...newHighBoard, bio: e.target.value})} className="login-field h-24 pt-4" /></div>
                      <div className="md:col-span-2"><label className="field-label">Photo</label><div className="relative h-24 bg-white/[0.02] border border-white/5 border-dashed rounded-xl flex items-center justify-center overflow-hidden"><input type="file" accept="image/*" onChange={e => openImageCropper(e.target.files[0], file => isEditingHighBoard ? setEditingHighBoard({...editingHighBoard, imageFile: file}) : setNewHighBoard({...newHighBoard, imageFile: file}), 1)} className="absolute inset-0 opacity-0 cursor-pointer z-20" /><div className="text-center"><Image size={24} className="mx-auto mb-1 text-primary/40"/><p className="text-[10px] font-black text-white/20 uppercase">{(isEditingHighBoard ? editingHighBoard.imageFile?.name : newHighBoard.imageFile?.name) || 'Choose Image'}</p></div></div></div>
                    </div>
                    <button type="submit" className="admin-action-btn w-full justify-center py-5">{loading ? 'Transmitting...' : 'Save High Board Member'}</button>
                  </form>
                </motion.div>
              </div>
            )}
        </AnimatePresence>
        {cropRequest && <ImageCropper {...cropRequest} onCancel={() => { setCropRequest(null); setCropQueue([]); }} onComplete={handleCropComplete} />}
      </div>
        </>
    </div>
  );
};

export default AdminDashboard;
