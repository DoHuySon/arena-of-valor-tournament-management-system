import React, { useEffect, useState } from "react";
import { toast } from "react-toastify";
import { useSearchParams } from "react-router-dom";
import axiosInstance from "../../../../api/axios";
import { useTournamentContext } from "../../../../context/TournamentContext";
import { useAuth } from "../../../../context/AuthContext";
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
import { tournamentRefereeAPI, TournamentReferee } from "../../../../api/tournamentRefereeAPI";
import { validateTournamentData } from "../../utils/tournamentUtils";
import { formatDateForAPI, formatDateTimeForAPI } from "../../utils/dateUtils";

interface CloneTournamentSplitViewProps {
  tournament: any;
  onSuccess?: () => void;
  onCancel?: () => void;
}

const CloneTournamentSplitView: React.FC<CloneTournamentSplitViewProps> = ({
  tournament: initialTournament,
  onSuccess,
  onCancel
}) => {
  const { refetchTournaments } = useTournamentContext();
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [searchParams, setSearchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState<TabType>(searchParams.get('tab') as TabType || 'info');
  
  const handleTabChange = (tab: TabType) => {
    setActiveTab(tab);
    setSearchParams({ tab });
  };
  const [formData, setFormData] = useState<Partial<Tournament>>({
    // Don't hardcode status - will be set from fetched tournament
    bannerUrl: "",
    bannerFile: undefined,
    seasonId: 0
  });
  const [prizes, setPrizes] = useState<TournamentPrize[]>([]);
  const [regulations, setRegulations] = useState<TournamentRegulation[]>([]);
  const [rules, setRules] = useState<TournamentRule[]>([]);
  const [timelines, setTimelines] = useState<TournamentTimeline[]>([]);
  const [seasons, setSeasons] = useState<Season[]>([]);
  const [referees, setReferees] = useState<TournamentReferee[]>([]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        // Fetch seasons
        const seasonRes = await axiosInstance.get('/api/seasons');
        if (seasonRes.data.data) {
          // Filter seasons to show only current year based on startDate
          const currentYear = new Date().getFullYear();
          const filteredSeasons = seasonRes.data.data.filter((season: Season) => {
            const startDate = new Date(season.startDate);
            return startDate.getFullYear() === currentYear;
          });
          setSeasons(filteredSeasons);
        }

        // Fetch complete tournament details
        const tournamentRes = await axiosInstance.get(`/api/tournaments/${initialTournament.id}`);
        const completeTournament = tournamentRes.data.data;

        if (!completeTournament) {
          throw new Error("Không tìm thấy dữ liệu giải đấu");
        }

        // Keep all data from original tournament, but status is always PLANNING for clones
        setFormData({
          ...completeTournament,
          id: undefined,
          title: `${completeTournament.title} (Bản sao)`,
          status: 'PLANNING', // Clone tournament always starts with PLANNING status
          registeredTeamsCount: 0, // Reset registered teams count for cloned tournament
          bannerFile: undefined
        });

        if (completeTournament.prizes && completeTournament.prizes.length > 0) {
          setPrizes(completeTournament.prizes.map((prize: TournamentPrize) => ({
            ...prize,
            id: undefined,
            tournamentId: undefined
          })));
        }

        if (completeTournament.regulations && completeTournament.regulations.length > 0) {
          setRegulations(completeTournament.regulations.map((regulation: TournamentRegulation) => ({
            ...regulation,
            id: undefined,
            tournamentId: undefined
          })));
        }

        if (completeTournament.timelines && completeTournament.timelines.length > 0) {
          setTimelines(completeTournament.timelines.map((timeline: TournamentTimeline) => ({
            ...timeline,
            id: undefined,
            tournamentId: undefined
          })));
        }

        if (completeTournament.tournamentRules && completeTournament.tournamentRules.length > 0) {
          setRules(completeTournament.tournamentRules.map((rule: TournamentRule) => ({
            ...rule,
            id: undefined,
            tournamentId: undefined,
            createdAt: undefined
          })));
        }
        
        // Load referees and set them to disabled status
        try {
          const refereesResponse = await tournamentRefereeAPI.getTournamentReferees(initialTournament.id);
          console.log("Referees response:", refereesResponse);
          
          if (refereesResponse.code === 200 && refereesResponse.data) {
            // Set all referees to disabled status when cloning
            const disabledReferees = refereesResponse.data.map((referee: any) => ({
              ...referee,
              id: undefined,
              tournamentId: undefined,
              status: 'DISABLED' as const
            }));
            console.log("Disabled referees for cloning:", disabledReferees);
            setReferees(disabledReferees);
          }
        } catch (refereesError) {
          console.log("No referees to clone or error loading referees:", refereesError);
        }
      } catch (error) {
        toast.error("Có lỗi xảy ra khi tải thông tin giải đấu");
      }
    };

    fetchData();
  }, [initialTournament.id]);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleFileSelect = (file: File) => {
    setFormData((prev) => ({ ...prev, bannerFile: file }));
  };

  const handleRemoveBanner = () => {
    setFormData((prev) => ({ ...prev, bannerUrl: undefined, bannerFile: undefined }));
  };

  const validateForm = () => {
    if (!formData.title?.trim()) {
      toast.error("Vui lòng nhập tên giải đấu");
      return false;
    }
    if (!formData.registrationOpenDate) {
      toast.error("Vui lòng chọn ngày mở đăng ký");
      return false;
    }
    if (!formData.endDate) {
      toast.error("Vui lòng chọn ngày kết thúc");
      return false;
    }
    if (!formData.competitionLocation?.trim()) {
      toast.error("Vui lòng nhập địa điểm thi đấu");
      return false;
    }
    if (!formData.numberOfTeam || formData.numberOfTeam < 2) {
      toast.error("Số đội tham gia phải lớn hơn hoặc bằng 2");
      return false;
    }
    if (new Date(formData.registrationOpenDate) >= new Date(formData.endDate)) {
      toast.error("Ngày mở đăng ký phải trước ngày kết thúc");
      return false;
    }
    return true;
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    
    // Check token trước khi làm gì
    const token = localStorage.getItem("accessToken");
    
    if (!token) {
      toast.error("Bạn chưa đăng nhập. Vui lòng đăng nhập lại!");
      return;
    }
    
    if (!validateForm()) return;

    // Validate tournament data
    const validationErrors = validateTournamentData({
      title: formData.title,
      organizationUnit: formData.organizationUnit,
      competitionLocation: formData.competitionLocation,
      endDate: formData.endDate,
      publishDate: formData.publishDate,
      registrationOpenDate: formData.registrationOpenDate,
      registrationCloseDate: formData.registrationCloseDate,
      registrationFee: formData.registrationFee
    });

    if (validationErrors.length > 0) {
      // Show all validation errors
      validationErrors.forEach((error: { field: string; message: string }) => {
        toast.error(error.message);
      });
      return;
    }

    setLoading(true);

    try {
      const formDataToSend = new FormData();

      // Build tournament object (NOT individual fields!)
      const tournamentData = {
        title: formData.title!,
        description: formData.description || '',
        ongoingStartDate: formatDateForAPI(formData.ongoingStartDate, false)!,  // LocalDate
        endDate: formatDateForAPI(formData.endDate, true)!,  // LocalDate
        publishDate: formatDateTimeForAPI(formData.publishDate, false) || null,  // LocalDateTime
        registrationOpenDate: formatDateTimeForAPI(formData.registrationOpenDate, false) || null,  // LocalDateTime
        registrationCloseDate: formatDateTimeForAPI(formData.registrationCloseDate, true) || null,  // LocalDateTime
        status: 'PLANNING', // Clone tournament always starts with PLANNING status (fixed, not from form)
        organizationUnit: formData.organizationUnit || '',
        numberOfTeam: formData.numberOfTeam || 0,
        competitionLocation: formData.competitionLocation || '',
        registrationFee: formData.registrationFee || 0,
        seasonId: formData.seasonId,
        createdByUserId: user?.id, // Add current user ID
        prizes: prizes.map((prize) => ({
          rank: prize.rank,
          prizeName: prize.prizeName,
          amount: prize.amount,
          description: prize.description
        })),
        regulations: regulations.map((regulation) => ({
          ruleTitle: regulation.ruleTitle,
          ruleContent: regulation.ruleContent
        })),
        timelines: timelines.map((timeline) => ({
          title: timeline.title,
          startDate: timeline.startDate,
          endDate: timeline.endDate
        })),
        tournamentRules: rules.map(({ id, tournamentId, createdAt, ...rest }) => rest),
        referees: referees.map((referee) => ({
          email: referee.email || '',
          status: 'DISABLED' // All cloned referees start as disabled
        }))
      };
      
      console.log("Tournament data being sent:", tournamentData);
      console.log("Referees being cloned:", tournamentData.referees);
      
      // Send as single JSON string with key "tournament"
      formDataToSend.append('tournament', JSON.stringify(tournamentData));

      if (formData.bannerFile) {
        formDataToSend.append('file', formData.bannerFile);
      }

      // Don't set Content-Type - let axios handle it with boundary
      await axiosInstance.post(`/api/tournaments/${initialTournament.id}/clone`, formDataToSend);

      // Await refetch to complete before showing toast
      await refetchTournaments();
      
      toast.success("Nhân bản giải đấu thành công!");
      
      if (onSuccess) onSuccess();
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || "Có lỗi xảy ra khi nhân bản giải đấu!";
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  // Don't show spinner if title is empty - user might be editing it

  const tabs = [
    { id: 'info' as TabType, label: 'Thông tin giải đấu' },
    { id: 'prizes' as TabType, label: 'Giải thưởng' },
    { id: 'regulations' as TabType, label: 'Lưu ý' },
    { id: 'rules' as TabType, label: 'Điều lệ' },
    { id: 'timeline' as TabType, label: 'Timeline' },
    { id: 'referees' as TabType, label: 'Trọng tài' },
  ];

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
              <TournamentInfoForm
                formData={formData as Tournament}
                seasons={seasons}
                onChange={handleChange}
                onFileSelect={handleFileSelect}
                onRemoveBanner={handleRemoveBanner}
                hideStatus={true}
              />
            </div>

            <ControlButtons
              onCancel={onCancel || (() => {})}
              onUpdate={(e: React.FormEvent) => {
                if (!loading) {
                  handleSubmit(e);
                }
              }}
              updating={loading}
              showSubmitType={true}
              buttonText="Tạo giải đấu"
              updatingText="Đang tạo giải đấu..."
            />
          </form>
        )}

        {activeTab === 'prizes' && (
          <div className="space-y-6">
            <div className="bg-brand-surface rounded-xl shadow-theme border border-brand-border p-6 hover:shadow-md transition-shadow">
              <PrizesEditor
                tournamentId={undefined}
                prizes={prizes}
                onPrizesChange={setPrizes}
              />
            </div>
            <ControlButtons
              onCancel={onCancel || (() => {})}
              onUpdate={handleSubmit}
              updating={loading}
              buttonText="Tạo giải đấu"
              updatingText="Đang tạo giải đấu..."
            />
          </div>
        )}

        {activeTab === 'regulations' && (
          <div className="space-y-6">
            <div className="bg-brand-surface rounded-xl shadow-theme border border-brand-border p-6 hover:shadow-md transition-shadow">
              <RegulationsEditor
                tournamentId={undefined}
                regulations={regulations}
                onRegulationsChange={setRegulations}
              />
            </div>
            <ControlButtons
              onCancel={onCancel || (() => {})}
              onUpdate={handleSubmit}
              updating={loading}
              buttonText="Tạo giải đấu"
              updatingText="Đang tạo giải đấu..."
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
              onCancel={onCancel || (() => {})}
              onUpdate={handleSubmit}
              updating={loading}
              buttonText="Tạo giải đấu"
              updatingText="Đang tạo giải đấu..."
            />
          </div>
        )}

        {activeTab === 'timeline' && (
          <div className="space-y-6">
            <div className="bg-brand-surface rounded-xl shadow-theme border border-brand-border p-6 hover:shadow-md transition-shadow">
              <TimelinesEditor
                tournamentId={undefined}
                timelines={timelines}
                onTimelinesChange={setTimelines}
              />
            </div>
            <ControlButtons
              onCancel={onCancel || (() => {})}
              onUpdate={handleSubmit}
              updating={loading}
              buttonText="Tạo giải đấu"
              updatingText="Đang tạo giải đấu..."
            />
          </div>
        )}
        
        {activeTab === 'referees' && (
          <div className="space-y-6">
            <div className="bg-brand-surface rounded-xl shadow-theme border border-brand-border p-6 hover:shadow-md transition-shadow">
              <div className="mb-4">
                <h3 className="text-lg font-semibold text-brand-text-main mb-2">
                  Trọng tài được nhân bản
                </h3>
                <p className="text-sm text-brand-text-muted mb-4">
                  Tất cả trọng tài từ giải đấu gốc sẽ được nhân bản với trạng thái "Vô hiệu hóa". 
                  Bạn có thể kích hoạt lại sau khi tạo giải đấu.
                </p>
              </div>
              
              <div className="border border-brand-border rounded-lg p-4 bg-brand-surface-soft">
                {referees.length > 0 ? (
                  <div className="space-y-2">
                    {referees.map((referee, index) => (
                      <div key={index} className="flex items-center justify-between p-3 bg-brand-surface rounded border border-brand-border">
                        <div>
                          <p className="font-medium text-brand-text-main">
                            {referee.name}
                          </p>
                          <p className="text-sm text-brand-text-muted">{referee.email}</p>
                        </div>
                        <span className="px-2 py-1 text-xs rounded-full bg-brand-surface-secondary text-brand-text-muted">
                          Vô hiệu hóa
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-brand-text-muted text-center py-4">
                    Giải đấu gốc chưa có trọng tài nào
                  </p>
                )}
              </div>
            </div>
            <ControlButtons
              onCancel={onCancel || (() => {})}
              onUpdate={handleSubmit}
              updating={loading}
              buttonText="Tạo giải đấu"
              updatingText="Đang tạo giải đấu..."
            />
          </div>
        )}
      </div>
    </div>
  );
};

export default CloneTournamentSplitView;
