from typing import Any, Dict, List, Literal, Optional
from pydantic import BaseModel, Field

FaceShape = Literal["OVAL", "ROUND", "SQUARE", "RECTANGLE", "HEART", "DIAMOND"]
HairLength = Literal["SHORT", "MEDIUM", "LONG"]
HairTexture = Literal["STRAIGHT", "WAVY", "CURLY", "COILY"]
HairType = Literal["FINE", "MEDIUM", "THICK"]
Maintenance = Literal["LOW", "MEDIUM", "HIGH"]


class FaceLandmarkPoint(BaseModel):
    name: str
    x: float
    y: float


class FaceMeasurements(BaseModel):
    faceLengthPx: int
    foreheadWidthPx: int
    cheekboneWidthPx: int
    jawlineWidthPx: int
    lengthToWidthRatio: float
    jawToForeheadRatio: float
    imageWidth: int
    imageHeight: int


class HairstyleItemSchema(BaseModel):
    id: str = ""
    name: str
    slug: str
    category: Literal["MEN", "WOMEN"]
    hairLength: HairLength
    hairTexture: HairTexture
    hairType: HairType
    maintenance: Maintenance
    faceShapes: List[FaceShape]
    description: str
    stylingTips: str
    matchingServiceKeywords: List[str]
    previewImage: str
    isActive: bool = True


class FaceAnalysisResponse(BaseModel):
    estimatedFaceShape: FaceShape
    confidence: float
    uncertaintyNote: str
    explanation: str
    measurements: FaceMeasurements
    landmarks: List[FaceLandmarkPoint]
    recommendedHairstyles: List[HairstyleItemSchema]
    providerMode: str
    isDemoMode: bool
    disclaimer: str


class TryOnJobCreateResponse(BaseModel):
    jobId: str
    status: Literal["QUEUED", "PROCESSING", "COMPLETED", "FAILED"]
    progress: int
    hairstyleId: str
    hairstyleName: str
    providerMode: str
    isDemoMode: bool
    providerLabel: str
    createdAt: str


class TryOnJobStatusResponse(BaseModel):
    jobId: str
    status: Literal["QUEUED", "PROCESSING", "COMPLETED", "FAILED"]
    progress: int
    hairstyleId: str
    hairstyleName: str
    providerMode: str
    isDemoMode: bool
    providerLabel: str
    generatedImageDataUrl: Optional[str] = None
    identityPreservedNote: Optional[str] = None
    errorMessage: Optional[str] = None
    createdAt: str
    completedAt: Optional[str] = None


class RecommendHairstylesRequest(BaseModel):
    faceShape: FaceShape
    hairLength: HairLength
    hairTexture: HairTexture
    hairType: HairType
    maintenance: Maintenance = "LOW"
    preferredCategory: Optional[Literal["MEN", "WOMEN"]] = None
    preferredHairstyle: Optional[str] = None
    catalog: Optional[List[HairstyleItemSchema]] = None


class RecommendedHairstyleItem(BaseModel):
    hairstyle: HairstyleItemSchema
    suitabilityScore: int
    explanation: str


class RecommendHairstylesResponse(BaseModel):
    recommendations: List[RecommendedHairstyleItem]
    disclaimer: str
    providerMode: str


class SalonWorkerCandidate(BaseModel):
    id: str
    name: str
    specialization: str
    experience: int
    averageRating: float


class SalonServiceCandidate(BaseModel):
    id: str
    name: str
    category: str
    price: float
    durationMinutes: int


class SalonCandidateInput(BaseModel):
    salonId: str
    salonName: str
    salonCoverImage: Optional[str] = None
    city: str
    address: str
    rating: float
    reviewCount: int
    distanceKm: Optional[float] = None
    isOpenNow: bool
    nextAvailableSlot: Optional[str] = None
    nextAvailableDate: Optional[str] = None
    matchingService: SalonServiceCandidate
    topWorker: Optional[SalonWorkerCandidate] = None


class RecommendationWeights(BaseModel):
    expertise: float = Field(default=0.30, ge=0.0, le=1.0)
    rating: float = Field(default=0.25, ge=0.0, le=1.0)
    distance: float = Field(default=0.20, ge=0.0, le=1.0)
    availability: float = Field(default=0.15, ge=0.0, le=1.0)
    price: float = Field(default=0.10, ge=0.0, le=1.0)


class RecommendSalonsRequest(BaseModel):
    hairstyleName: str
    hairstyleKeywords: List[str] = Field(default_factory=list)
    radiusKm: float = 25.0
    weights: RecommendationWeights = Field(default_factory=RecommendationWeights)
    candidates: List[SalonCandidateInput]


class ScoreBreakdown(BaseModel):
    expertise: float
    rating: float
    distance: float
    availability: float
    price: float


class RecommendedSalonResult(BaseModel):
    salonId: str
    salonName: str
    salonCoverImage: Optional[str] = None
    city: str
    address: str
    rating: float
    reviewCount: int
    distanceKm: Optional[float] = None
    isOpenNow: bool
    nextAvailableSlot: Optional[str] = None
    nextAvailableDate: Optional[str] = None
    matchingService: SalonServiceCandidate
    topWorker: Optional[SalonWorkerCandidate] = None
    recommendationScore: float
    scoreBreakdown: ScoreBreakdown
    reasons: List[str]


class RecommendSalonsResponse(BaseModel):
    recommendations: List[RecommendedSalonResult]
    weightsUsed: RecommendationWeights


class ProductContextItem(BaseModel):
    id: str
    name: str
    brand: str
    category: str
    description: str
    price: float
    volume: Optional[str] = None
    stock: int
    rating: float
    suitableHairTypes: List[str] = Field(default_factory=list)
    suitableHairstyles: List[str] = Field(default_factory=list)


class ChatHistoryMessage(BaseModel):
    role: Literal["USER", "ASSISTANT", "SYSTEM"]
    content: str


class ChatRequest(BaseModel):
    message: str = Field(..., min_length=2, max_length=1500)
    history: List[ChatHistoryMessage] = Field(default_factory=list)
    faceShape: Optional[str] = None
    hairType: Optional[str] = None
    hairTexture: Optional[str] = None
    preferredHairstyle: Optional[str] = None
    products: List[ProductContextItem] = Field(default_factory=list)
    salons: List[SalonCandidateInput] = Field(default_factory=list)


class ChatResponse(BaseModel):
    reply: str
    matchedProductIds: List[str]
    matchedSalonIds: List[str]
    providerMode: str
    isDemoMode: bool
    medicalDisclaimerTriggered: bool = False
