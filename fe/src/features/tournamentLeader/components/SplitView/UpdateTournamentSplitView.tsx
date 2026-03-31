import React, { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { toast } from "react-toastify";
import axiosInstance from "../../../../api/axios";
import { Spinner } from "../../../../components/ui/loading/Spinner";
import { useTournamentContext } from "../../../../context/TournamentContext";
import { ControlButtons } from "../../components/Button/ControlButtons";
import {
  TournamentInfoForm,
  PrizesEditor,
  RegulationsEditor,
  RulesEditor,
  TimelinesEditor,
  TabNavigation,
  Tournament,
  Season,
  TournamentPrize,
  TournamentRegulation,
  TournamentRule,
  TournamentTimeline,
  TabType
} from "../../index";
import { BracketTab } from "../../../bracket/pages/BracketTab";
import TournamentRefereesTab from "../Referee/TournamentRefereesTab";
import { validateTournamentData } from "../../utils/tournamentUtils";
import { formatDateForAPI, formatDateTimeForAPI } from "../../utils/dateUtils";

interface UpdateTournamentSplitViewProps {
  tournamentId: number;
  onSuccess?: () => void;
  onCancel?: () => void;
}

const UpdateTournamentSplitView: React.FC<UpdateTournamentSplitViewProps> = ({
  tournamentId,
  onSuccess,
  onCancel
}) => {
  const { refetchTournaments } = useTournamentContext();
  const [searchParams, setSearchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState<TabType>((searchParams.get('tab') as TabType) || 'info');
  const [formData, setFormData] = useState<Tournament | null>(null);
  const [prizes, setPrizes] = useState<TournamentPrize[]>([]);
  const [regulations, setRegulations] = useState<TournamentRegulation[]>([]);
  const [rules, setRules] = useState<TournamentRule[]>([]);
  const [timelines, setTimelines] = useState<TournamentTimeline[]>([]);
  const [seasons, setSeasons] = useState<Season[]>([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);

  // Set default tab in URL if not present
  useEffect(() => {
    if (!searchParams.get('tab')) {
      setSearchParams({ tab: 'info' }, { replace: true });
    }
  }, []);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [tournamentRes, seasonRes] = await Promise.all([
          axiosInstance.get(`/api/tournaments/${tournamentId}`),
          axiosInstance.get(`/api/seasons`)
        ]);

        if (tournamentRes.data.data) {
          const tournament = tournamentRes.data.data;
          setFormData(tournament);

          if (tournament.prizes) {
            setPrizes(tournament.prizes.map((prize: TournamentPrize) => ({
              ...prize,
              tournamentId: tournament.id
            })));
          }

          if (tournament.regulations) {
            setRegulations(tournament.regulations.map((regulation: TournamentRegulation) => ({
              ...regulation,
              tournamentId: tournament.id
            })));
          }

          if (tournament.tournamentRules) {
            const mappedRules = tournament.tournamentRules.map((rule: TournamentRule) => ({
              ...rule,
              tournamentId: tournament.id
            }));
            setRules(mappedRules);
          }

          if (tournament.timelines) {
            setTimelines(tournament.timelines.map((timeline: TournamentTimeline) => ({
              ...timeline,
              tournamentId: tournament.id
            })));
          }
        }
        if (seasonRes.data.data) {
          // Filter seasons to show only current year based on startDate
          const currentYear = new Date().getFullYear();
          const filteredSeasons = seasonRes.data.data.filter((season: Season) => {
            const startDate = new Date(season.startDate);
            return startDate.getFullYear() === currentYear;
          });
          setSeasons(filteredSeasons);
        }
      } catch (error) {
        toast.error("Không thể tải dữ liệu giải đấu");
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [tournamentId]);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;

    if ((name === 'registrationOpenDate' || name === 'endDate') && value) {
      const dateValue = new Date(value);
      const year = dateValue.getFullYear();
      if (year < 2000 || year > 2100) {
        toast.error(`${name === 'registrationOpenDate' ? 'Ngày mở đăng ký' : 'Ngày kết thúc'} không hợp lệ. Năm phải từ 2000 đến 2100.`);
        return;
      }
    }

    setFormData((prev) => (prev ? { ...prev, [name]: value } : prev));
  };

  const handleFileSelect = (file: File) => {
    setFormData((prev) => (prev ? { ...prev, bannerFile: file } : null));
  };

  const handleRemoveBanner = () => {
    setFormData((prev) => (prev ? { ...prev, bannerUrl: undefined, bannerFile: undefined } : null));
  };

  const validateDate = (dateStr: string): boolean => {
    const date = new Date(dateStr);
    const year = date.getFullYear();
    return year >= 2000 && year <= 2100;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData || updating) return;

    // Only submit basic tournament info when on info tab
    if (activeTab === 'info') {
      await handleUpdateInfo();
    }
  };

  const handleUpdateInfo = async () => {
    if (!formData || updating) return;

    // Validate basic date format
    if (!validateDate(formData.registrationOpenDate)) {
      toast.error("Ngày mở đăng ký không hợp lệ. Vui lòng kiểm tra lại.");
      return;
    }
    if (!validateDate(formData.endDate)) {
      toast.error("Ngày kết thúc không hợp lệ. Vui lòng kiểm tra lại.");
      return;
    }

    if (formData.description && formData.description.length > 1000) {
      toast.error("Mô tả giải đấu không được vượt quá 1000 ký tự");
      return;
    }

    // Validate tournament data
    const validationErrors = validateTournamentData({
      title: formData.title,
      organizationUnit: formData.organizationUnit,
      competitionLocation: formData.competitionLocation,
      ongoingStartDate: formData.ongoingStartDate,
      endDate: formData.endDate,
      publishDate: formData.publishDate,
      registrationOpenDate: formData.registrationOpenDate,
      registrationCloseDate: formData.registrationCloseDate,
      registrationFee: formData.registrationFee
    });

    if (validationErrors.length > 0) {
      // Show all validation errors
      validationErrors.forEach(error => {
        toast.error(error.message);
      });
      return;
    }

    setUpdating(true);

    try {
      const formDataToSend = new FormData();

      const tournamentData = {
        title: formData.title,
        description: formData.description || '',
        ongoingStartDate: formatDateForAPI(formData.ongoingStartDate, false),  // LocalDate
        endDate: formatDateForAPI(formData.endDate, true),  // LocalDate
        publishDate: formatDateTimeForAPI(formData.publishDate, false) || null,  // LocalDateTime
        registrationOpenDate: formatDateTimeForAPI(formData.registrationOpenDate, false) || null,  // LocalDateTime
        registrationCloseDate: formatDateTimeForAPI(formData.registrationCloseDate, true) || null,  // LocalDateTime
        status: formData.status,
        organizationUnit: formData.organizationUnit || '',
        numberOfTeam: formData.numberOfTeam || 0,
        competitionLocation: formData.competitionLocation || '',
        registrationFee: formData.registrationFee || 0,
        seasonId: formData.seasonId,
        // Remove ALL ids - backend will clear() and create new ones
        prizes: prizes.map(({ id, tournamentId, ...rest }) => rest),
        regulations: regulations.map(({ id, tournamentId, ...rest }) => rest),
        tournamentRules: rules.map(({ id, tournamentId, createdAt, ...rest }) => rest),
        timelines: timelines.map(({ id, tournamentId, ...rest }) => rest)
      };

      formDataToSend.append('tournament', JSON.stringify(tournamentData));

      if (formData.bannerFile) {
        formDataToSend.append('file', formData.bannerFile);
      }

      await axiosInstance.put(`/api/tournaments/${tournamentId}`, formDataToSend);

      await refetchTournaments();
      toast.success("Cập nhật thông tin giải đấu thành công!");

      if (onSuccess) onSuccess();
      
      // Reload page after successful update
      setTimeout(() => {
        window.location.reload();
      }, 1000);
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || "Có lỗi xảy ra khi cập nhật giải đấu!";
      toast.error(errorMessage);
    } finally {
      setUpdating(false);
    }
  };

  const handleSaveTab = async () => {
    if (!formData || updating) return;

    setUpdating(true);
    try {
      const formDataToSend = new FormData();

      const tournamentData = {
        title: formData.title,
        description: formData.description || '',
        ongoingStartDate: formatDateForAPI(formData.ongoingStartDate, false),  // LocalDate
        endDate: formatDateForAPI(formData.endDate, true),  // LocalDate
        publishDate: formatDateTimeForAPI(formData.publishDate, false) || null,  // LocalDateTime
        registrationOpenDate: formatDateTimeForAPI(formData.registrationOpenDate, false) || null,  // LocalDateTime
        registrationCloseDate: formatDateTimeForAPI(formData.registrationCloseDate, true) || null,  // LocalDateTime
        status: formData.status,
        organizationUnit: formData.organizationUnit || '',
        numberOfTeam: formData.numberOfTeam || 0,
        competitionLocation: formData.competitionLocation || '',
        registrationFee: formData.registrationFee || 0,
        seasonId: formData.seasonId,
        // Remove ALL ids - backend will clear() and create new ones
        prizes: prizes.map(({ id, tournamentId, ...rest }) => rest),
        regulations: regulations.map(({ id, tournamentId, ...rest }) => rest),
        tournamentRules: rules.map(({ id, tournamentId, createdAt, ...rest }) => rest),
        timelines: timelines.map(({ id, tournamentId, ...rest }) => rest)
      };

      formDataToSend.append('tournament', JSON.stringify(tournamentData));

      if (formData.bannerFile) {
        formDataToSend.append('file', formData.bannerFile);
      }

      await axiosInstance.put(`/api/tournaments/${tournamentId}`, formDataToSend);

      await refetchTournaments();
      toast.success("Cập nhật thành công!");

      if (onSuccess) onSuccess();
      
      // Reload page after successful update
      setTimeout(() => {
        window.location.reload();
      }, 1000);
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || "Có lỗi xảy ra khi cập nhật!";
      toast.error(errorMessage);
    } finally {
      setUpdating(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Spinner />
      </div>
    );
  }

  if (!formData) {
    return (
      <div className="p-6 text-center text-gray-500">
        Không thể tải thông tin giải đấu
      </div>
    );
  }

  // Check tournament status to disable tabs
  const isRegistrationOpen = formData.status === 'REGISTRATION_OPEN';
  const isRegistrationClose = formData.status === 'REGISTRATION_CLOSE';
  const isOngoing = formData.status === 'ONGOING';
  const isRestrictedStatus = isRegistrationOpen || isRegistrationClose || isOngoing;

  const tabs = [
    { id: 'info' as TabType, label: 'Thông tin giải đấu' },
    { id: 'prizes' as TabType, label: 'Giải thưởng', disabled: isRestrictedStatus },
    { id: 'regulations' as TabType, label: 'Lưu ý', disabled: isRestrictedStatus },
    { id: 'rules' as TabType, label: 'Điều lệ', disabled: isRestrictedStatus },
    { id: 'timeline' as TabType, label: 'Timeline' },
    { id: 'bracket' as TabType, label: 'Nhánh đấu' },
    { id: 'referees' as TabType, label: 'Trọng tài' },
  ];

  const handleTabChange = (tab: TabType) => {
    setActiveTab(tab);
    setSearchParams({ tab });
  };

  return (
    <div>
      {/* Tabs */}
      <div className="px-6 pt-3">
        <TabNavigation tabs={tabs} activeTab={activeTab} onTabChange={handleTabChange} />
      </div>

      {/* Content */}
      <div className="px-6 pt-3 pb-6">
        {activeTab === 'info' && (
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="bg-brand-surface rounded-xl shadow-theme border border-brand-border p-6 hover:shadow-md transition-shadow">
              <h3 className="text-2xl font-bold text-brand-text-main mb-6">Thông tin giải đấu</h3>
              <TournamentInfoForm
                formData={formData}
                seasons={seasons}
                onChange={handleChange}
                onFileSelect={handleFileSelect}
                onRemoveBanner={handleRemoveBanner}
              />
            </div>

            <ControlButtons
              onCancel={onCancel || (() => { })}
              onUpdate={(e: React.FormEvent) => {
                if (!updating) {
                  handleSubmit(e);
                }
              }}
              updating={updating}
              showSubmitType={true}
            />
          </form>
        )}

        {activeTab === 'prizes' && (
          <div className="space-y-6">
            <div className="bg-brand-surface rounded-xl shadow-theme border border-brand-border p-6 hover:shadow-md transition-shadow">
              <h3 className="text-lg font-semibold text-brand-text-main mb-4">Giải thưởng</h3>
              <PrizesEditor
                tournamentId={undefined}
                prizes={prizes}
                onPrizesChange={setPrizes}
              />
            </div>
            <ControlButtons
              onCancel={onCancel || (() => { })}
              onUpdate={handleSaveTab}
              updating={updating}
            />
          </div>
        )}

        {activeTab === 'regulations' && (
          <div className="space-y-6">
            <div className="bg-brand-surface rounded-xl shadow-theme border border-brand-border p-6 hover:shadow-md transition-shadow">
              <h3 className="text-lg font-semibold text-brand-text-main mb-4">Lưu ý</h3>
              <RegulationsEditor
                tournamentId={undefined}
                regulations={regulations}
                onRegulationsChange={setRegulations}
              />
            </div>
            <ControlButtons
              onCancel={onCancel || (() => { })}
              onUpdate={handleSaveTab}
              updating={updating}
            />
          </div>
        )}

        {activeTab === 'rules' && (
          <div className="space-y-6">
            <div className="bg-brand-surface rounded-xl shadow-theme border border-brand-border p-6 hover:shadow-md transition-shadow">
              <RulesEditor
                tournamentId={undefined}
                rules={rules}
                onRulesChange={setRules}
              />
            </div>
            <ControlButtons
              onCancel={onCancel || (() => { })}
              onUpdate={handleSaveTab}
              updating={updating}
            />
          </div>
        )}

        {activeTab === 'timeline' && (
          <div className="space-y-6">
            <div className="bg-brand-surface rounded-xl shadow-theme border border-brand-border p-6 hover:shadow-md transition-shadow">
              <h3 className="text-lg font-semibold text-brand-text-main mb-4">Lịch trình giải đấu</h3>
              <TimelinesEditor
                tournamentId={undefined}
                timelines={timelines}
                onTimelinesChange={setTimelines}
              />
            </div>
            <ControlButtons
              onCancel={onCancel || (() => { })}
              onUpdate={handleSaveTab}
              updating={updating}
            />
          </div>
        )}

        {activeTab === 'bracket' && (
          <div className="space-y-6">
            <div className="bg-brand-surface rounded-xl shadow-theme border border-brand-border p-6 hover:shadow-md transition-shadow">
              <BracketTab tournamentId={tournamentId} />
            </div>
            <ControlButtons
              onCancel={onCancel || (() => { })}
              onUpdate={handleSaveTab}
              updating={updating}
            />
          </div>
        )}

        {activeTab === 'referees' && (
          <div className="space-y-6">
            <div className="bg-brand-surface rounded-xl shadow-theme border border-brand-border p-6 hover:shadow-md transition-shadow">
              <TournamentRefereesTab 
                tournamentId={tournamentId} 
                readOnly={formData?.status === 'FINISHED' || formData?.status === 'CANCELLED'} 
              />
            </div>
            <ControlButtons
              onCancel={onCancel || (() => { })}
              onUpdate={handleSaveTab}
              updating={updating}
            />
          </div>
        )}
      </div>
    </div>
  );
};

export default UpdateTournamentSplitView;
