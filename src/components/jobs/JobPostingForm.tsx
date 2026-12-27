import { APPLY_METHOD_MESSAGE, hasApplyMethod } from '@/lib/applyMethod';
import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useCreateJob } from '@/hooks/useJobs';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { useUserProfile } from '@/hooks/useUserProfile';
import { sanitizeInput, sanitizeHtml, sanitizeUrl, sanitizeEmail } from '@/lib/sanitize';
import { AlertCircle, CheckCircle2, Clock, MapPin, Globe, X } from 'lucide-react';

interface JobFormData {
  title: string;
  institution: string;
  department: string;
  location: string;
  country: string;
  region: string;
  job_type: 'PhD' | 'Postdoc' | 'Faculty' | 'Research Staff' | 'Research Assistant' | 'Internship' | 'Other';
  description: string;
  requirements: string;
  application_deadline: string;
  duration: string;
  application_url: string;
  contact_email: string;
  pi_name: string;
  funding_source: string;
  is_remote: boolean;
  tags: string;
}

const JobPostingForm = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { data: userProfile, isLoading: profileLoading } = useUserProfile();
  const createJobMutation = useCreateJob();
  const [isRemote, setIsRemote] = useState(false);
  const [selectedCountry, setSelectedCountry] = useState("none");
  const [selectedRegion, setSelectedRegion] = useState("none");
  const [jobTypeTouched, setJobTypeTouched] = useState(false);
  const jobTypeRef = React.useRef<HTMLButtonElement>(null);

  const regions = [
    { value: "north-america", label: "North America" },
    { value: "europe", label: "Europe" },
    { value: "asia", label: "Asia" },
    { value: "oceania", label: "Oceania" },
    { value: "south-america", label: "South America" },
    { value: "africa", label: "Africa" }
  ];

  const countries = [
    // North America
    { value: "us", label: "United States", region: "north-america" },
    { value: "ca", label: "Canada", region: "north-america" },
    { value: "mx", label: "Mexico", region: "north-america" },

    // Europe
    { value: "uk", label: "United Kingdom", region: "europe" },
    { value: "de", label: "Germany", region: "europe" },
    { value: "fr", label: "France", region: "europe" },
    { value: "nl", label: "Netherlands", region: "europe" },
    { value: "ch", label: "Switzerland", region: "europe" },
    { value: "se", label: "Sweden", region: "europe" },
    { value: "dk", label: "Denmark", region: "europe" },
    { value: "no", label: "Norway", region: "europe" },
    { value: "fi", label: "Finland", region: "europe" },
    { value: "it", label: "Italy", region: "europe" },
    { value: "es", label: "Spain", region: "europe" },
    { value: "at", label: "Austria", region: "europe" },
    { value: "be", label: "Belgium", region: "europe" },
    { value: "ie", label: "Ireland", region: "europe" },
    { value: "pt", label: "Portugal", region: "europe" },

    // Asia
    { value: "jp", label: "Japan", region: "asia" },
    { value: "sg", label: "Singapore", region: "asia" },
    { value: "kr", label: "South Korea", region: "asia" },
    { value: "cn", label: "China", region: "asia" },
    { value: "in", label: "India", region: "asia" },
    { value: "hk", label: "Hong Kong", region: "asia" },
    { value: "tw", label: "Taiwan", region: "asia" },
    { value: "th", label: "Thailand", region: "asia" },
    { value: "my", label: "Malaysia", region: "asia" },

    // Oceania
    { value: "au", label: "Australia", region: "oceania" },
    { value: "nz", label: "New Zealand", region: "oceania" },

    // South America
    { value: "br", label: "Brazil", region: "south-america" },
    { value: "ar", label: "Argentina", region: "south-america" },
    { value: "cl", label: "Chile", region: "south-america" },
    { value: "co", label: "Colombia", region: "south-america" },
    { value: "pe", label: "Peru", region: "south-america" },

    // Africa
    { value: "za", label: "South Africa", region: "africa" },
    { value: "eg", label: "Egypt", region: "africa" },
    { value: "ng", label: "Nigeria", region: "africa" },
    { value: "ke", label: "Kenya", region: "africa" },
    { value: "gh", label: "Ghana", region: "africa" },
    { value: "ma", label: "Morocco", region: "africa" },
    { value: "tn", label: "Tunisia", region: "africa" },
    { value: "et", label: "Ethiopia", region: "africa" }
  ];

  const { register, handleSubmit, setValue, watch, formState: { errors, touchedFields }, setFocus } = useForm<JobFormData>({
    mode: 'onBlur', // Validate on blur, not on change
  });

  const onSubmit = async (data: JobFormData, isDraft = false, submitForApproval = false) => {
    // Validate required fields for all submissions (drafts and non-drafts)
    // Check for job_type specifically since it's not using standard validation
    if (!data.job_type) {
      toast({
        title: "Job type required",
        description: "Please select a job type.",
        variant: "destructive",
      });
      // Focus and scroll to job type field
      jobTypeRef.current?.focus();
      jobTypeRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }

    // A job that is submitted or published must say how to apply. A draft may
    // be saved without it.
    if (!isDraft && !hasApplyMethod(data)) {
      toast({
        title: "How to apply is required",
        description: APPLY_METHOD_MESSAGE,
        variant: "destructive",
      });
      setFocus('application_url');
      document.getElementById('application_url')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }

    if (Object.keys(errors).length > 0) {
      // Get first error and show toast
      const firstError = Object.keys(errors)[0] as keyof JobFormData;
      const errorMessage = errors[firstError]?.message || 'Please fix validation errors';

      toast({
        title: "Validation error",
        description: errorMessage,
        variant: "destructive",
      });

      // Focus and scroll to first error field
      setFocus(firstError);
      document.getElementById(firstError)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }

    if (!user) {
      toast({
        title: "Authentication required",
        description: "Please sign in to post a job.",
        variant: "destructive",
      });
      return;
    }

    // Only block if trying to publish directly without approval
    if (!isDraft && !submitForApproval && !userProfile?.is_approved_poster) {
      toast({
        title: "Approval required",
        description: "You need to be approved as a job poster before you can publish jobs directly.",
        variant: "destructive",
      });
      return;
    }

    try {
      // Enhance location data with structured info
      let enhancedLocation = data.location;
      if (selectedCountry && selectedCountry !== "none" && selectedRegion && selectedRegion !== "none") {
        const country = countries.find(c => c.value === selectedCountry);
        const region = regions.find(r => r.value === selectedRegion);

        // If location doesn't already contain country info, append it
        if (country && !enhancedLocation.toLowerCase().includes(country.label.toLowerCase())) {
          enhancedLocation = `${enhancedLocation}, ${country.label}`;
        }
      }

      // Determine job status based on submission type and user permissions
      let jobStatus: 'draft' | 'pending' | 'approved' = 'draft';
      let isPublished = false;

      if (isDraft) {
        jobStatus = 'draft';
        isPublished = false;
      } else if (submitForApproval) {
        jobStatus = 'pending';
        isPublished = false;
      } else {
        // Direct publish - only allowed for experienced users
        if (userProfile?.can_publish_directly) {
          jobStatus = 'approved';
          isPublished = true;
        } else {
          // Force to pending approval for new users
          jobStatus = 'pending';
          isPublished = false;
        }
      }

      // Sanitize all inputs before submission
      const jobData = {
        title: sanitizeInput(data.title, 200),
        institution: sanitizeInput(data.institution, 200),
        department: data.department ? sanitizeInput(data.department, 200) : null,
        location: sanitizeInput(enhancedLocation, 200),
        description: sanitizeHtml(data.description),
        requirements: data.requirements ? sanitizeHtml(data.requirements) : null,
        duration: data.duration ? sanitizeInput(data.duration, 100) : null,
        application_url: data.application_url ? sanitizeUrl(data.application_url) : null,
        contact_email: data.contact_email ? sanitizeEmail(data.contact_email) : null,
        pi_name: data.pi_name ? sanitizeInput(data.pi_name, 200) : null,
        funding_source: data.funding_source ? sanitizeInput(data.funding_source, 200) : null,
        job_type: data.job_type,
        is_remote: isRemote,
        application_deadline: data.application_deadline || null,
        is_published: isPublished,
        approval_status: jobStatus,
        tags: data.tags ? data.tags.split(',').map(tag => sanitizeInput(tag.trim(), 50)).filter(tag => tag) : []
      };

      await createJobMutation.mutateAsync(jobData);

      // Show appropriate success message based on job status
      if (isDraft) {
        toast({
          title: "Draft saved successfully!",
          description: "Your job draft has been saved. You can submit it for approval or publish it later from your profile.",
        });
      } else if (jobStatus === 'pending') {
        toast({
          title: "Job submitted for approval!",
          description: "Your job posting has been submitted and is waiting for admin approval before going live.",
        });
      } else if (jobStatus === 'approved') {
        toast({
          title: "Job posted successfully!",
          description: "Your job posting has been published and is now live on the job board.",
        });
      }

      navigate('/profile');
    } catch (error: any) {
      console.error('Job posting error:', error);

      // Extract meaningful error message
      let errorMessage = "There was an error creating your job posting. Please try again.";

      if (error?.message) {
        // Check for common constraint violations
        if (error.message.includes('title_length')) {
          errorMessage = "Job title must be between 5 and 200 characters.";
        } else if (error.message.includes('institution_length')) {
          errorMessage = "Institution name must be between 2 and 200 characters.";
        } else if (error.message.includes('description_length')) {
          errorMessage = "Job description must be between 50 and 10,000 characters.";
        } else if (error.message.includes('new row violates row-level security policy')) {
          errorMessage = "You don't have permission to post jobs. Please contact an administrator.";
        } else {
          errorMessage = error.message;
        }
      }

      toast({
        title: "Error posting job",
        description: errorMessage,
        variant: "destructive",
      });
    }
  };

  if (!user) {
    return (
      <div className="container mx-auto px-4 py-8">
        <Card className="max-w-md mx-auto">
          <CardContent className="p-6 text-center">
            <h2 className="text-xl font-semibold mb-4">Authentication Required</h2>
            <p className="text-gray-600 mb-4">Please sign in to post a job.</p>
            <Button onClick={() => navigate('/auth')}>Sign In</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (profileLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <Card className="max-w-md mx-auto">
          <CardContent className="p-6 text-center">
            <p className="text-gray-600">Loading your profile...</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const getApprovalStatusAlert = () => {
    if (!userProfile) return null;

    const status = userProfile.approval_status;
    const isApprovedPoster = userProfile.is_approved_poster;
    const canPublishDirectly = userProfile.can_publish_directly;
    const approvedJobsCount = userProfile.approved_jobs_count || 0;

    if (isApprovedPoster) {
      if (canPublishDirectly) {
        return (
          <Alert className="border-green-200 bg-green-50">
            <CheckCircle2 className="h-4 w-4 text-green-600" />
            <AlertDescription className="text-green-800">
              ✨ <strong>Experienced Poster:</strong> You can publish jobs directly to the job board! You have {approvedJobsCount} approved job{approvedJobsCount !== 1 ? 's' : ''}.
            </AlertDescription>
          </Alert>
        );
      } else {
        return (
          <Alert className="border-brand-surface-2 bg-brand-surface">
            <Clock className="h-4 w-4 text-brand-navy" />
            <AlertDescription className="text-brand-navy">
              <strong>New Poster:</strong> Your jobs will be reviewed before publication. After 3 approved jobs, you can publish directly. Current: {approvedJobsCount}/3 approved job{approvedJobsCount !== 1 ? 's' : ''}.
            </AlertDescription>
          </Alert>
        );
      }
    }

    if (status === 'pending') {
      return (
        <Alert className="border-yellow-200 bg-yellow-50">
          <Clock className="h-4 w-4 text-yellow-600" />
          <AlertDescription className="text-yellow-800">
            Your job posting approval is pending review. You cannot post jobs until approved by an administrator.
          </AlertDescription>
        </Alert>
      );
    }

    if (status === 'rejected') {
      return (
        <Alert className="border-red-200 bg-red-50">
          <AlertCircle className="h-4 w-4 text-red-600" />
          <AlertDescription className="text-red-800">
            Your job posting request was rejected. Please contact an administrator for more information.
          </AlertDescription>
        </Alert>
      );
    }

    return (
      <Alert className="border-brand-surface-2 bg-brand-surface">
        <AlertCircle className="h-4 w-4 text-brand-navy" />
        <AlertDescription className="text-brand-navy">
          You need to request approval to post jobs. Please update your profile to request job posting privileges.
        </AlertDescription>
      </Alert>
    );
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <Card className="max-w-4xl mx-auto">
        <CardHeader>
          <CardTitle className="text-2xl">Post a New Job</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {getApprovalStatusAlert()}

          <form className="space-y-6">
            <div className="grid md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label htmlFor="title">Job Title *</Label>
                <Input
                  id="title"
                  {...register('title', {
                    required: 'Job title is required',
                    minLength: { value: 5, message: 'Title must be at least 5 characters' },
                    maxLength: { value: 200, message: 'Title must be less than 200 characters' }
                  })}
                  placeholder="e.g., PhD Position in Computational Social Science"
                  className={errors.title && touchedFields.title ? 'border-red-500' : ''}
                />
                {errors.title && touchedFields.title && (
                  <p className="text-sm text-red-600">{errors.title.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="job_type">Job Type *</Label>
                <Select
                  onValueChange={(value) => {
                    setValue('job_type', value as JobFormData['job_type']);
                    setJobTypeTouched(true);
                  }}
                  onOpenChange={(open) => {
                    if (!open && !watch('job_type')) {
                      setJobTypeTouched(true);
                    }
                  }}
                >
                  <SelectTrigger
                    ref={jobTypeRef}
                    className={jobTypeTouched && !watch('job_type') ? 'border-red-500' : ''}
                  >
                    <SelectValue placeholder="Select job type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="PhD">PhD</SelectItem>
                    <SelectItem value="Postdoc">Postdoc</SelectItem>
                    <SelectItem value="Faculty">Faculty</SelectItem>
                    <SelectItem value="Research Staff">Research Staff</SelectItem>
                    <SelectItem value="Research Assistant">Research Assistant</SelectItem>
                    <SelectItem value="Internship">Internship</SelectItem>
                    <SelectItem value="Other">Other</SelectItem>
                  </SelectContent>
                </Select>
                {jobTypeTouched && !watch('job_type') && (
                  <p className="text-sm text-red-600">Job type is required</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="institution">Institution *</Label>
                <Input
                  id="institution"
                  {...register('institution', {
                    required: 'Institution is required',
                    minLength: { value: 2, message: 'Institution must be at least 2 characters' },
                    maxLength: { value: 200, message: 'Institution must be less than 200 characters' }
                  })}
                  placeholder="e.g., Stanford University"
                  className={errors.institution && touchedFields.institution ? 'border-red-500' : ''}
                />
                {errors.institution && touchedFields.institution && (
                  <p className="text-sm text-red-600">{errors.institution.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="department">Department</Label>
                <Input
                  id="department"
                  {...register('department')}
                  placeholder="e.g., Computer Science"
                />
              </div>

              <div className="space-y-4">
                <div className="space-y-2">
                  <Label className="flex items-center gap-2">
                    <MapPin className="w-4 h-4" />
                    Location *
                  </Label>
                  <Input
                    id="location"
                    {...register('location', {
                      required: 'Location is required',
                      minLength: { value: 2, message: 'Location must be at least 2 characters' }
                    })}
                    placeholder="e.g., Stanford, CA (City, State/Province)"
                  />
                  {errors.location && <p className="text-sm text-red-600">{errors.location.message}</p>}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="text-sm text-gray-600">Region (Optional)</Label>
                    <Select value={selectedRegion} onValueChange={(value) => {
                      setSelectedRegion(value);
                      setSelectedCountry("none"); // Clear country when region changes
                    }}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select region" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">
                          <div className="flex items-center gap-2 text-gray-500">
                            <X className="w-3 h-3" />
                            No region selected
                          </div>
                        </SelectItem>
                        {regions.map((region) => (
                          <SelectItem key={region.value} value={region.value}>
                            <div className="flex items-center gap-2">
                              <Globe className="w-3 h-3" />
                              {region.label}
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label className="text-sm text-gray-600">Country (Optional)</Label>
                    <Select value={selectedCountry} onValueChange={(value) => {
                      setSelectedCountry(value);
                      // Auto-select region when country is selected
                      if (value !== "none") {
                        const country = countries.find(c => c.value === value);
                        if (country && country.region !== selectedRegion) {
                          setSelectedRegion(country.region);
                        }
                      }
                    }}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select country" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">
                          <div className="flex items-center gap-2 text-gray-500">
                            <X className="w-3 h-3" />
                            No country selected
                          </div>
                        </SelectItem>
                        {countries
                          .filter(country => selectedRegion === "none" || country.region === selectedRegion)
                          .map((country) => (
                            <SelectItem key={country.value} value={country.value}>
                              {country.label}
                            </SelectItem>
                          ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="text-xs text-gray-500 bg-gray-50 p-3 rounded-lg">
                  <strong>Note:</strong> The structured region/country helps improve search and filtering.
                  If you don't select these, users can still find your position through the location text.
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="pi_name">Principal Investigator</Label>
                <Input
                  id="pi_name"
                  {...register('pi_name')}
                  placeholder="e.g., Dr. Jane Smith"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="duration">Duration</Label>
                <Input
                  id="duration"
                  {...register('duration')}
                  placeholder="e.g., 3 years, 6 months"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="application_deadline">Application Deadline</Label>
                <Input
                  id="application_deadline"
                  type="date"
                  {...register('application_deadline')}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="application_url">Application URL</Label>
                <p className="text-xs text-gray-500">
                  Give an application URL, a contact email, or both. One of them is required to submit.
                </p>
                <Input
                  id="application_url"
                  type="url"
                  {...register('application_url')}
                  placeholder="https://example.com/apply"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="contact_email">Contact Email</Label>
                <Input
                  id="contact_email"
                  type="email"
                  {...register('contact_email')}
                  placeholder="contact@institution.edu"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="funding_source">Funding Source</Label>
                <Input
                  id="funding_source"
                  {...register('funding_source')}
                  placeholder="e.g., NSF Grant #123456"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="tags">Tags (comma-separated)</Label>
                <Input
                  id="tags"
                  {...register('tags')}
                  placeholder="e.g., machine learning, social networks, NLP"
                />
              </div>
            </div>

            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="description">Job Description *</Label>
                <Textarea
                  id="description"
                  {...register('description', {
                    required: 'Job description is required',
                    minLength: { value: 50, message: 'Description must be at least 50 characters' },
                    maxLength: { value: 10000, message: 'Description must be less than 10,000 characters' }
                  })}
                  placeholder="Provide a detailed description of the position..."
                  rows={6}
                  className={errors.description && touchedFields.description ? 'border-red-500' : ''}
                />
                {errors.description && touchedFields.description && (
                  <p className="text-sm text-red-600">{errors.description.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="requirements">Requirements</Label>
                <Textarea
                  id="requirements"
                  {...register('requirements')}
                  placeholder="List the qualifications and requirements..."
                  rows={4}
                />
              </div>
            </div>

            <div className="bg-brand-surface p-4 rounded-lg border border-brand-surface-2">
              <div className="flex items-center space-x-3">
                <Checkbox
                  id="is_remote"
                  checked={isRemote}
                  onCheckedChange={(checked) => setIsRemote(checked === true)}
                />
                <div>
                  <Label htmlFor="is_remote" className="font-medium text-brand-navy cursor-pointer">
                    This is a remote position
                  </Label>
                  <p className="text-xs text-brand-navy mt-1">
                    Check this if the position can be performed remotely or is location-independent
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => navigate('/')}
              >
                Cancel
              </Button>
              
              <Button
                type="button"
                variant="secondary"
                onClick={handleSubmit((data) => onSubmit(data, true))}
                disabled={createJobMutation.isPending}
              >
                {createJobMutation.isPending ? 'Saving...' : 'Save as Draft'}
              </Button>

              {userProfile?.can_publish_directly ? (
                // Experienced users can publish directly
                <Button
                  type="button"
                  onClick={handleSubmit((data) => onSubmit(data, false))}
                  disabled={createJobMutation.isPending || !userProfile?.is_approved_poster}
                >
                  {createJobMutation.isPending ? 'Publishing...' : 'Publish Job'}
                </Button>
              ) : (
                // New users must submit for approval
                <Button
                  type="button"
                  onClick={handleSubmit((data) => onSubmit(data, false, true))}
                  disabled={createJobMutation.isPending}
                >
                  {createJobMutation.isPending ? 'Submitting...' : 'Submit for Approval'}
                </Button>
              )}
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};

export default JobPostingForm;
