'use client';

import Image from 'next/image';

import { useState, useEffect, useRef } from 'react';
import {
  Wrench,
  Plus,
  Edit,
  Trash2,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Eye,
  Check,
  GripVertical,
  ChevronUp,
  ChevronDown,
  Search,
  GraduationCap,
  Upload,
  Image as ImageIcon,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableHeader,
  TableBody,
  TableHead,
  TableRow,
  TableCell,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import EntityGallerySection, {
  type QueuedGalleryImage,
  uploadQueuedGalleryImages,
} from '@/components/EntityGallerySection';

interface FacultyOption {
  id: string;
  name: string;
  designation?: string | null;
}

interface ScholarOption {
  id: string;
  name: string;
  supervisor?: string;
  description?: string | null;
}

interface FacilityData {
  id: string;
  name: string;
  description: string;
  image?: string | null;
  sortOrder?: number;
  faculties?: FacultyOption[];
  students?: ScholarOption[];
  createdAt?: string;
}

interface RawFacilityResponse extends Omit<FacilityData, 'students'> {
  students?: Array<{
    id?: string;
    uid?: string;
    name: string;
    faculty?: { name: string };
    supervisor?: string;
    description?: string | null;
  }>;
}

export default function FacilityManagementSection() {
  const [facilities, setFacilities] = useState<FacilityData[]>([]);
  const [facultyList, setFacultyList] = useState<FacultyOption[]>([]);
  const [scholarList, setScholarList] = useState<ScholarOption[]>([]);
  const [loading, setLoading] = useState(true);

  // Modal states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingFacility, setEditingFacility] = useState<FacilityData | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    imageFile: null as File | null,
    imageUrl: '',
    selectedFacultyIds: [] as string[],
    selectedStudentIds: [] as string[],
  });
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [galleryFiles, setGalleryFiles] = useState<QueuedGalleryImage[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Delete modal state
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Reordering states
  const [draggedFacilityIndex, setDraggedFacilityIndex] = useState<number | null>(null);
  const [dragOverFacilityIndex, setDragOverFacilityIndex] = useState<number | null>(null);
  const [isReordering, setIsReordering] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const handleDragStart = (e: React.DragEvent<HTMLTableRowElement>, index: number) => {
    setDraggedFacilityIndex(index);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', String(index));
  };

  const handleDragOver = (e: React.DragEvent<HTMLTableRowElement>, index: number) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverFacilityIndex !== index) {
      setDragOverFacilityIndex(index);
    }
  };

  const handleDrop = async (e: React.DragEvent<HTMLTableRowElement>, targetIndex: number) => {
    e.preventDefault();
    if (draggedFacilityIndex === null || draggedFacilityIndex === targetIndex) {
      setDraggedFacilityIndex(null);
      setDragOverFacilityIndex(null);
      return;
    }

    const updatedList = [...facilities];
    const [draggedItem] = updatedList.splice(draggedFacilityIndex, 1);
    updatedList.splice(targetIndex, 0, draggedItem);

    const itemsToUpdate = updatedList.map((item, idx) => ({
      id: item.id,
      sortOrder: idx + 1,
    }));

    setFacilities(updatedList.map((item, idx) => ({ ...item, sortOrder: idx + 1 })));
    setDraggedFacilityIndex(null);
    setDragOverFacilityIndex(null);
    setIsReordering(true);

    try {
      const res = await fetch('/api/admin/facilities/reorder', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items: itemsToUpdate }),
      });

      if (!res.ok) {
        throw new Error('Failed to save facility order');
      }
      setSuccessMsg('Facility arrangement updated successfully');
      setTimeout(() => setSuccessMsg(null), 3000);
    } catch (err) {
      console.error('Failed to reorder facilities:', err);
      fetchData();
    } finally {
      setIsReordering(false);
    }
  };

  const handleDragEnd = () => {
    setDraggedFacilityIndex(null);
    setDragOverFacilityIndex(null);
  };

  const moveFacility = async (index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= facilities.length) return;

    const updatedList = [...facilities];
    const temp = updatedList[index];
    updatedList[index] = updatedList[targetIndex];
    updatedList[targetIndex] = temp;

    const itemsToUpdate = updatedList.map((item, idx) => ({
      id: item.id,
      sortOrder: idx + 1,
    }));

    setFacilities(updatedList.map((item, idx) => ({ ...item, sortOrder: idx + 1 })));
    setIsReordering(true);

    try {
      const res = await fetch('/api/admin/facilities/reorder', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items: itemsToUpdate }),
      });

      if (!res.ok) {
        throw new Error('Failed to save facility order');
      }
      setSuccessMsg('Facility arrangement updated successfully');
      setTimeout(() => setSuccessMsg(null), 3000);
    } catch (err) {
      console.error('Failed to reorder facilities:', err);
      fetchData();
    } finally {
      setIsReordering(false);
    }
  };

  const fetchData = async () => {
    setLoading(true);
    try {
      const [facilitiesRes, facultyRes, scholarsRes] = await Promise.all([
        fetch('/api/facilities'),
        fetch('/api/public/faculty'),
        fetch('/api/public/scholars'),
      ]);

      if (facilitiesRes.ok) {
        const data: RawFacilityResponse[] = await facilitiesRes.json();
        setFacilities(
          (data || []).map((fac) => ({
            ...fac,
            students: (fac.students || []).map((s) => ({
              id: s.uid || s.id || '',
              name: s.name,
              supervisor: s.faculty?.name || s.supervisor,
              description: s.description,
            })),
          }))
        );
      }

      if (facultyRes.ok) {
        const fData: FacultyOption[] = await facultyRes.json();
        setFacultyList(fData.map((f) => ({ id: f.id, name: f.name, designation: f.designation })));
      }

      if (scholarsRes.ok) {
        const sData: ScholarOption[] = await scholarsRes.json();
        setScholarList(
          (sData || []).map((s) => ({
            id: s.id,
            name: s.name,
            supervisor: s.supervisor,
            description: s.description,
          }))
        );
      }
    } catch (err) {
      console.error('Failed to fetch facilities, faculty, or scholars:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const openAddModal = () => {
    setError(null);
    setEditingFacility(null);
    setFormData({
      name: '',
      description: '# Facility Specifications\n\nEnter instrumentation specifications, operating guidelines, user booking procedures, and capabilities using Markdown...',
      imageFile: null,
      imageUrl: '',
      selectedFacultyIds: [],
      selectedStudentIds: [],
    });
    setImagePreview(null);
    setGalleryFiles([]);
    setIsModalOpen(true);
  };

  const openEditModal = (facItem: FacilityData) => {
    setError(null);
    setEditingFacility(facItem);
    setFormData({
      name: facItem.name || '',
      description: facItem.description || '',
      imageFile: null,
      imageUrl: facItem.image || '',
      selectedFacultyIds: facItem.faculties ? facItem.faculties.map((f) => f.id) : [],
      selectedStudentIds: facItem.students ? facItem.students.map((s) => s.id) : [],
    });
    setImagePreview(facItem.image || null);
    setGalleryFiles([]);
    setIsModalOpen(true);
  };

  const toggleFacultySelection = (facultyId: string) => {
    setFormData((prev) => {
      const exists = prev.selectedFacultyIds.includes(facultyId);
      if (exists) {
        return {
          ...prev,
          selectedFacultyIds: prev.selectedFacultyIds.filter((id) => id !== facultyId),
        };
      } else {
        return {
          ...prev,
          selectedFacultyIds: [...prev.selectedFacultyIds, facultyId],
        };
      }
    });
  };

  const toggleStudentSelection = (studentId: string) => {
    setFormData((prev) => {
      const exists = prev.selectedStudentIds.includes(studentId);
      if (exists) {
        return {
          ...prev,
          selectedStudentIds: prev.selectedStudentIds.filter((id) => id !== studentId),
        };
      } else {
        return {
          ...prev,
          selectedStudentIds: [...prev.selectedStudentIds, studentId],
        };
      }
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    if (!formData.name.trim()) {
      setError('Facility Name is required');
      return;
    }
    if (!formData.description.trim()) {
      setError('Facility Description is required');
      return;
    }

    setSaving(true);

    try {
      const isEdit = !!editingFacility;
      const url = isEdit ? `/api/facilities/${editingFacility.id}` : '/api/facilities';
      const method = isEdit ? 'PUT' : 'POST';

      const payload = new FormData();
      payload.append('name', formData.name.trim());
      payload.append('description', formData.description.trim());
      payload.append('facultyIds', JSON.stringify(formData.selectedFacultyIds));
      payload.append('studentIds', JSON.stringify(formData.selectedStudentIds));

      if (formData.imageFile) {
        payload.append('image', formData.imageFile);
      } else if (!imagePreview) {
        payload.append('removeImage', 'true');
      } else if (formData.imageUrl) {
        payload.append('imageUrl', formData.imageUrl.trim());
      }

      const res = await fetch(url, {
        method,
        body: payload,
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Failed to save facility record.');
        return;
      }

      const savedFacilityId = isEdit ? editingFacility.id : data?.facility?.id;
      if (savedFacilityId && galleryFiles.length > 0) {
        const galleryErr = await uploadQueuedGalleryImages('facilities', savedFacilityId, galleryFiles);
        if (galleryErr) {
          alert(`Facility details saved, but gallery photos failed to upload: ${galleryErr}`);
        }
      }

      setSuccessMsg(isEdit ? 'Central facility updated successfully!' : 'New central facility added!');
      setGalleryFiles([]);
      setIsModalOpen(false);
      await fetchData();

      setTimeout(() => setSuccessMsg(null), 4000);
    } catch (err) {
      console.error('Error saving facility:', err);
      setError('An unexpected error occurred while saving.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deletingId) return;
    setIsDeleting(true);
    try {
      const res = await fetch(`/api/facilities/${deletingId}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        setSuccessMsg('Facility record deleted successfully.');
        setDeletingId(null);
        await fetchData();
        setTimeout(() => setSuccessMsg(null), 4000);
      } else {
        const data = await res.json();
        alert(data.error || 'Failed to delete facility.');
      }
    } catch (err) {
      console.error('Failed to delete facility:', err);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-8 font-sans">
      {/* Header Banner / Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-transparent py-2 rounded-none shadow-none font-sans">
        <div>
          <h2 className="text-3xl font-bold font-serif text-slate-900 flex items-center gap-2">
            <Wrench className="w-7 h-7 text-oxford" />
            <span>Facilities</span>
            <Badge variant="outline" className="ml-2 font-mono text-xs border-oxford text-oxford">
              {facilities.length} Facilities
            </Badge>
          </h2>
          <p className="text-slate-600 text-base mt-1">
            Add, update, or remove central research instrumentation facilities, technical specifications, hero images, and faculty in-charge assignments.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="icon"
            onClick={fetchData}
            className="h-11 w-11 text-slate-700 hover:text-slate-950"
            title="Refresh Facilities"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </Button>
          <Button
            variant="default"
            onClick={openAddModal}
            className="flex items-center gap-2 py-3 px-5 font-semibold rounded-xl shadow-xs transition-all text-base cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Facility</span>
          </Button>
        </div>
      </div>

      {/* Search & Drag Reorder Guidance */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="w-5 h-5 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <Input
            placeholder="Search by facility name or in-charge faculty..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-11 text-base h-12 w-full"
          />
        </div>
        {!searchTerm && facilities.length > 1 && (
          <div className="flex items-center gap-2 px-3.5 py-2 bg-indigo-50 border border-indigo-200/80 rounded-xl text-indigo-800 text-xs font-sans font-medium whitespace-nowrap shadow-xs">
            <GripVertical className="w-4 h-4 text-indigo-600 shrink-0" />
            <span>Drag rows to reorder public ranking</span>
          </div>
        )}
      </div>

      {/* Success Notification */}
      {successMsg && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center gap-2.5 text-emerald-800 text-sm font-semibold animate-fadeIn font-sans">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Facilities Table Card */}
      <Card className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden font-sans">
        <CardHeader className="p-6 pb-4 border-b border-slate-100 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle className="text-xl font-bold font-serif text-slate-900 flex items-center gap-2">
            <span>Department Facilities & Instrumentation</span>
            <Badge variant="outline" className="border-oxford/30 text-oxford text-xs ml-1 font-mono">
              {facilities.length} Facilities
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0 overflow-x-auto">
          {loading ? (
            <div className="p-12 text-center text-slate-500 space-y-3">
              <RefreshCw className="w-7 h-7 animate-spin mx-auto text-oxford" />
              <p className="text-xs">Loading central facilities...</p>
            </div>
          ) : facilities.length === 0 ? (
            <div className="p-12 text-center text-slate-500 space-y-3">
              <Wrench className="w-10 h-10 mx-auto text-slate-400" />
              <p className="text-sm font-semibold text-slate-800">No Facilities recorded yet</p>
              <Button
                onClick={openAddModal}
                variant="default"
                size="sm"
                className="mt-2 text-xs"
              >
                <Plus className="w-3.5 h-3.5 mr-1" /> Add First Facility
              </Button>
            </div>
          ) : (
            <Table className="text-sm">
              <TableHeader>
                <TableRow>
                  <TableHead className="w-32 text-base font-bold">Order</TableHead>
                  <TableHead className="font-bold w-24">Facility Image</TableHead>
                  <TableHead className="font-bold">Facility Name</TableHead>
                  <TableHead className="font-bold">Members (Faculty & Scholars)</TableHead>
                  <TableHead className="text-right font-bold">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {facilities
                  .filter((facItem) => {
                    if (!searchTerm.trim()) return true;
                    const term = searchTerm.toLowerCase();
                    return (
                      facItem.name.toLowerCase().includes(term) ||
                      (facItem.faculties || []).some((f) => f.name.toLowerCase().includes(term)) ||
                      (facItem.students || []).some((s) => s.name.toLowerCase().includes(term))
                    );
                  })
                  .map((facItem, idx) => {
                    const isDragging = draggedFacilityIndex === idx;
                    const isDragOver = dragOverFacilityIndex === idx && draggedFacilityIndex !== idx;

                    return (
                      <TableRow
                        key={facItem.id}
                        draggable={!searchTerm}
                        onDragStart={(e) => handleDragStart(e, idx)}
                        onDragOver={(e) => handleDragOver(e, idx)}
                        onDrop={(e) => handleDrop(e, idx)}
                        onDragEnd={handleDragEnd}
                        className={`transition-all duration-200 select-none ${isDragging
                            ? 'opacity-30 bg-slate-200 scale-[0.99] border-2 border-dashed border-oxford'
                            : isDragOver
                              ? 'border-t-4 border-oxford bg-oxford/10 shadow-lg'
                              : 'hover:bg-slate-50/60'
                          }`}
                      >
                        {/* Drag Handle & Order Controls */}
                        <TableCell className="py-4 whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            {/* Grip Icon */}
                            <div
                              className={`p-1 rounded transition-colors ${searchTerm
                                  ? 'opacity-30 cursor-not-allowed text-slate-300'
                                  : 'cursor-grab active:cursor-grabbing text-slate-400 hover:text-oxford hover:bg-slate-200/60'
                                }`}
                              title={searchTerm ? 'Clear search filter to reorder' : 'Drag to reorder facility'}
                            >
                              <GripVertical className="w-4 h-4" />
                            </div>

                            {/* Order Badge */}
                            <span className="font-mono text-xs font-bold text-slate-700 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded-md min-w-[32px] text-center shadow-2xs">
                              #{idx + 1}
                            </span>

                            {/* Quick Move Up/Down Buttons */}
                            {!searchTerm && (
                              <div className="flex flex-col -space-y-0.5 ml-1">
                                <button
                                  type="button"
                                  disabled={idx === 0 || isReordering}
                                  onClick={() => moveFacility(idx, 'up')}
                                  className="text-slate-400 hover:text-oxford disabled:opacity-20 disabled:hover:text-slate-400 p-0.5 rounded transition-colors cursor-pointer"
                                  aria-label={`Move ${facItem.name} up`}
                                  title="Move Up"
                                >
                                  <ChevronUp className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  disabled={idx === facilities.length - 1 || isReordering}
                                  onClick={() => moveFacility(idx, 'down')}
                                  className="text-slate-400 hover:text-oxford disabled:opacity-20 disabled:hover:text-slate-400 p-0.5 rounded transition-colors cursor-pointer"
                                  aria-label={`Move ${facItem.name} down`}
                                  title="Move Down"
                                >
                                  <ChevronDown className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            )}
                          </div>
                        </TableCell>

                        <TableCell className="py-4">
                          <div className="w-16 h-11 rounded-lg bg-slate-100 overflow-hidden border border-slate-200 relative shrink-0">
                            <Image unoptimized width={800} height={500}
                              src={facItem.image || 'https://images.unsplash.com/photo-1581093458791-9f3c3900df4b?auto=format&fit=crop&q=80'}
                              alt={facItem.name}
                              className="w-full h-full object-cover"
                            />
                          </div>
                        </TableCell>
                        <TableCell className="py-4">
                          <div className="font-bold text-slate-900 text-base font-serif">{facItem.name}</div>
                        </TableCell>
                        <TableCell className="py-4">
                          <div className="space-y-1.5">
                            {facItem.faculties && facItem.faculties.length > 0 && (
                              <div className="flex flex-wrap gap-1.5">
                                {facItem.faculties.map((f) => (
                                  <span
                                    key={f.id}
                                    className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200"
                                  >
                                    {f.name}
                                  </span>
                                ))}
                              </div>
                            )}
                            {facItem.students && facItem.students.length > 0 && (
                              <div className="flex flex-wrap gap-1.5">
                                {facItem.students.map((s) => (
                                  <span
                                    key={s.id}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-emerald-50 text-emerald-800 border border-emerald-200"
                                  >
                                    <GraduationCap className="w-3 h-3 text-emerald-600 shrink-0" />
                                    <span>{s.name}</span>
                                  </span>
                                ))}
                              </div>
                            )}
                            {(!facItem.faculties || facItem.faculties.length === 0) &&
                              (!facItem.students || facItem.students.length === 0) && (
                                <span className="text-slate-400 italic text-xs">No members assigned</span>
                              )}
                          </div>
                        </TableCell>
                        <TableCell className="px-6 py-4 text-right space-x-2 whitespace-nowrap">
                          <a
                            href="/facilities"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 hover:text-slate-950 transition-all"
                          >
                            <Eye className="w-3.5 h-3.5" /> View Page
                          </a>
                          <Button
                            variant="secondary"
                            size="icon"
                            onClick={() => openEditModal(facItem)}
                            className="h-9 w-9 text-slate-600 hover:text-slate-900"
                            title="Edit Facility"
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="destructive"
                            size="icon"
                            onClick={() => setDeletingId(facItem.id)}
                            className="h-9 w-9"
                            title="Delete Facility"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Add / Edit Facility Modal */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="bg-white border border-slate-200 text-slate-900 max-w-2xl max-h-[90vh] overflow-y-auto p-6 sm:p-8 rounded-2xl shadow-2xl font-sans">
          <DialogHeader className="border-b border-slate-100 pb-4">
            <DialogTitle className="text-xl sm:text-2xl font-serif font-bold text-slate-900 flex items-center gap-2">
              <Wrench className="w-6 h-6 text-oxford" />
              <span>{editingFacility ? 'Edit Central Facility' : 'Add New Central Facility'}</span>
            </DialogTitle>
          </DialogHeader>

          {error && (
            <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl flex items-center gap-2 text-rose-700 text-sm font-semibold">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSave} className="space-y-5 pt-3">
            <div className="space-y-1.5">
              <label className="text-sm font-bold text-slate-800">
                Facility Name <span className="text-rose-500">*</span>
              </label>
              <Input
                type="text"
                placeholder="e.g. Vibrating Sample Magnetometer (VSM) System"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="text-base font-serif"
                required
              />
            </div>

            {/* Cover / Hero Image Upload */}
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-2">
                Facility Hero Image (Optional)
              </label>
              <div className="flex items-center gap-4">
                <div className="relative w-24 h-24 rounded-2xl overflow-hidden bg-slate-100 border border-slate-200 shrink-0">
                  {imagePreview ? (
                    <Image unoptimized width={800} height={500}
                      src={imagePreview}
                      alt="Facility Preview"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center text-slate-400">
                      <ImageIcon className="w-6 h-6 mb-1 opacity-50" />
                      <span className="text-[10px] font-medium">No photo</span>
                    </div>
                  )}
                </div>

                <div className="flex flex-col gap-2">
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => fileInputRef.current?.click()}
                      className="text-xs font-semibold rounded-xl flex items-center gap-1.5 cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>{imagePreview ? 'Change Photo' : 'Upload Photo'}</span>
                    </Button>

                    {imagePreview && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setFormData({ ...formData, imageFile: null, imageUrl: '' });
                          setImagePreview(null);
                          if (fileInputRef.current) fileInputRef.current.value = '';
                        }}
                        className="text-xs text-rose-600 hover:text-rose-700 font-semibold rounded-xl cursor-pointer"
                      >
                        Remove
                      </Button>
                    )}
                  </div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) => {
                      const file = e.target.files?.[0] || null;
                      if (file) {
                        setFormData({ ...formData, imageFile: file, imageUrl: '' });
                        setImagePreview(URL.createObjectURL(file));
                      }
                    }}
                    className="hidden"
                  />
                  <p className="text-[11px] text-slate-500">Supports JPG, PNG, or WebP. Auto-optimized to WebP.</p>
                </div>
              </div>
            </div>

            {/* Markdown Description */}
            <div className="space-y-1.5">
              <label className="text-sm font-bold text-slate-800">
                Technical Description & Operating Specifications (Markdown Supported) <span className="text-rose-500">*</span>
              </label>
              <textarea
                rows={8}
                placeholder="Write facility specifications, measurement ranges, operating guidelines, and booking info using Markdown..."
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="w-full bg-white border border-slate-200 rounded-xl p-3.5 text-sm text-slate-900 font-sans focus:outline-none focus:ring-2 focus:ring-oxford leading-relaxed"
                required
              />
            </div>

            {/* Faculty In-Charge */}
            <div className="space-y-1.5">
              <label className="text-sm font-bold text-slate-800">
                Faculty In-Charge
              </label>
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl max-h-48 overflow-y-auto space-y-1.5">
                {facultyList.length === 0 ? (
                  <p className="text-xs text-slate-500 italic">No faculty members found in database.</p>
                ) : (
                  facultyList.map((fac) => {
                    const isSelected = formData.selectedFacultyIds.includes(fac.id);
                    return (
                      <button
                        key={fac.id}
                        type="button"
                        onClick={() => toggleFacultySelection(fac.id)}
                        className={`w-full flex items-center justify-between p-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${isSelected
                            ? 'bg-oxford text-white border border-oxford shadow-xs'
                            : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
                          }`}
                      >
                        <span>{fac.name} ({fac.designation || 'Faculty'})</span>
                        {isSelected ? (
                          <Check className="w-4 h-4 text-white" />
                        ) : (
                          <Plus className="w-3.5 h-3.5 text-slate-400" />
                        )}
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            {/* Associated Research Scholars */}
            <div className="space-y-1.5">
              <label className="text-sm font-bold text-slate-800 flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <GraduationCap className="w-4 h-4 text-emerald-600" />
                  <span>Research Scholars Associated</span>
                </span>
                <span className="text-xs font-normal text-slate-500">
                  {formData.selectedStudentIds.length} selected
                </span>
              </label>
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl max-h-48 overflow-y-auto space-y-1.5">
                {scholarList.length === 0 ? (
                  <p className="text-xs text-slate-500 italic">No research scholars found in database.</p>
                ) : (
                  scholarList.map((sch) => {
                    const isSelected = formData.selectedStudentIds.includes(sch.id);
                    return (
                      <button
                        key={sch.id}
                        type="button"
                        onClick={() => toggleStudentSelection(sch.id)}
                        className={`w-full flex items-center justify-between p-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer text-left ${isSelected
                            ? 'bg-emerald-700 text-white border border-emerald-700 shadow-xs'
                            : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
                          }`}
                      >
                        <div className="flex flex-col">
                          <span>{sch.name}</span>
                          {sch.supervisor && (
                            <span className={`text-[10px] font-normal ${isSelected ? 'text-emerald-100' : 'text-slate-500'}`}>
                              Supervisor: {sch.supervisor}
                            </span>
                          )}
                        </div>
                        {isSelected ? (
                          <Check className="w-4 h-4 text-white shrink-0 ml-2" />
                        ) : (
                          <Plus className="w-3.5 h-3.5 text-slate-400 shrink-0 ml-2" />
                        )}
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            {/* Facility Photo Gallery */}
            <EntityGallerySection
              entityId={editingFacility ? editingFacility.id : null}
              entityType="facilities"
              title="Facility Photo Gallery"
              createButtonLabel="Create Facility"
              updateButtonLabel="Save Changes"
              queuedFiles={galleryFiles}
              setQueuedFiles={setGalleryFiles}
            />

            <DialogFooter className="border-t border-slate-100 pt-4 gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsModalOpen(false)}
                disabled={saving}
                className="cursor-pointer"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={saving}
                className="bg-oxford hover:bg-slate-800 text-white font-semibold cursor-pointer"
              >
                {saving ? (
                  <span className="flex items-center gap-1.5">
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Saving...</span>
                  </span>
                ) : editingFacility ? (
                  'Save Changes'
                ) : (
                  'Create Facility'
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Modal */}
      <Dialog open={!!deletingId} onOpenChange={() => setDeletingId(null)}>
        <DialogContent className="max-w-md bg-white border border-slate-200 p-6 rounded-2xl shadow-xl font-sans">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-rose-600 flex items-center gap-2">
              <AlertCircle className="w-5 h-5" />
              <span>Confirm Facility Deletion</span>
            </DialogTitle>
          </DialogHeader>
          <p className="text-sm text-slate-600 leading-relaxed">
            Are you sure you want to delete this central facility record? This action cannot be undone.
          </p>
          <DialogFooter className="pt-4 gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setDeletingId(null)}
              disabled={isDeleting}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              size="sm"
              onClick={handleDelete}
              disabled={isDeleting}
            >
              {isDeleting ? 'Deleting...' : 'Delete Facility'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
