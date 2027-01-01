from datetime import datetime, timezone

from sqlalchemy import Column, DateTime, ForeignKey, Integer, JSON, String, Text, UniqueConstraint
from sqlalchemy.orm import relationship

from app.database import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class Project(Base):
    __tablename__ = "projects"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    description = Column(Text, nullable=True)
    requirements = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    agent_runs = relationship("AgentRun", back_populates="project")
    recommendations = relationship("Recommendation", back_populates="project")
    decisions = relationship("Decision", back_populates="project")
    verifications = relationship("Verification", back_populates="project")
    audit_events = relationship("AuditEvent", back_populates="project")


class AgentRun(Base):
    __tablename__ = "agent_runs"

    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id"), nullable=False, index=True)
    mode = Column(String, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    project = relationship("Project", back_populates="agent_runs")
    recommendations = relationship("Recommendation", back_populates="run")


class Recommendation(Base):
    __tablename__ = "recommendations"

    id = Column(Integer, primary_key=True, index=True)
    run_id = Column(Integer, ForeignKey("agent_runs.id"), nullable=False, index=True)
    project_id = Column(Integer, ForeignKey("projects.id"), nullable=False, index=True)
    agent = Column(String, nullable=False)
    category = Column(String, nullable=False)
    value = Column(String, nullable=False)
    reason = Column(Text, nullable=True)
    source = Column(String, nullable=True)
    status = Column(String, nullable=False, default="pending")
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    run = relationship("AgentRun", back_populates="recommendations")
    project = relationship("Project", back_populates="recommendations")


class Decision(Base):
    __tablename__ = "decisions"
    __table_args__ = (UniqueConstraint("project_id", "category", name="uq_decisions_project_category"),)

    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id"), nullable=False, index=True)
    category = Column(String, nullable=False)
    approved_value = Column(String, nullable=False)
    approved_by = Column(String, nullable=False)
    approved_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    project = relationship("Project", back_populates="decisions")


class Verification(Base):
    __tablename__ = "verifications"

    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id"), nullable=False, index=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    log = Column(JSON, nullable=False, default=list)

    project = relationship("Project", back_populates="verifications")
    files = relationship("VerificationFile", back_populates="verification")
    findings = relationship("Finding", back_populates="verification")


class VerificationFile(Base):
    __tablename__ = "verification_files"

    id = Column(Integer, primary_key=True, index=True)
    verification_id = Column(Integer, ForeignKey("verifications.id"), nullable=False, index=True)
    filename = Column(String, nullable=False)
    content = Column(Text, nullable=False)

    verification = relationship("Verification", back_populates="files")
    findings = relationship("Finding", back_populates="file")


class Finding(Base):
    __tablename__ = "findings"

    id = Column(Integer, primary_key=True, index=True)
    verification_id = Column(Integer, ForeignKey("verifications.id"), nullable=False, index=True)
    file_id = Column(Integer, ForeignKey("verification_files.id"), nullable=False, index=True)
    decision_id = Column(Integer, ForeignKey("decisions.id"), nullable=False, index=True)
    category = Column(String, nullable=False)
    expected = Column(String, nullable=False)
    actual = Column(String, nullable=True)
    line_number = Column(Integer, nullable=True)
    snippet = Column(Text, nullable=True)
    result = Column(String, nullable=False)
    status = Column(String, nullable=False, default="open")
    resolution_note = Column(Text, nullable=True)
    resolved_by = Column(String, nullable=True)
    resolved_at = Column(DateTime(timezone=True), nullable=True)

    verification = relationship("Verification", back_populates="findings")
    file = relationship("VerificationFile", back_populates="findings")
    decision = relationship("Decision")


class AuditEvent(Base):
    __tablename__ = "audit_events"

    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("projects.id"), nullable=False, index=True)
    actor = Column(String, nullable=False)
    action = Column(String, nullable=False)
    details = Column(JSON, nullable=False, default=dict)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    project = relationship("Project", back_populates="audit_events")
