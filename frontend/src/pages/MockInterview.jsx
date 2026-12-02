import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import Card from "../components/ui/Card";
import Button from "../components/ui/Button";
import ErrorBoundary from "../components/ErrorBoundary";
import InterviewConfigurator from "../components/mockInterview/InterviewConfigurator";
import InterviewResults from "../components/mockInterview/InterviewResults";
import InterviewRoom from "../components/mockInterview/InterviewRoom";
import interviewService from "../services/interviewService";

function errorText(error) {
  return error?.response?.data?.message || "The saved interview could not be opened.";
}

export default function MockInterview() {
  const [searchParams, setSearchParams] = useSearchParams();
  const sessionId = searchParams.get("session");
  const [session, setSession] = useState(null);
  const [isLoading, setIsLoading] = useState(Boolean(sessionId));
  const [loadError, setLoadError] = useState("");
  const [isRetryingEvaluation, setIsRetryingEvaluation] = useState(false);
  const [evaluationRetryError, setEvaluationRetryError] = useState("");
  const sessionRef = useRef(null);

  useEffect(() => {
    if (!sessionId) {
      sessionRef.current = null;
      setSession(null);
      setIsLoading(false);
      setLoadError("");
      return undefined;
    }
    if (sessionRef.current?.id === sessionId) return undefined;

    let active = true;
    setSession(null);
    setIsLoading(true);
    setLoadError("");
    interviewService.getSession(sessionId)
      .then(({ data }) => {
        if (!active) return;
        sessionRef.current = data;
        setSession(data);
      })
      .catch((error) => {
        if (active) setLoadError(errorText(error));
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => { active = false; };
  }, [sessionId]);

  const openSession = (id) => {
    const next = new URLSearchParams(searchParams);
    next.set("session", id);
    setSearchParams(next);
  };

  const handleStartInterview = async (config) => {
    const { data } = await interviewService.startInterview(config);
    sessionRef.current = data;
    setSession(data);
    const next = new URLSearchParams(searchParams);
    next.set("session", data.id);
    setSearchParams(next);
  };

  const handleSessionUpdate = (updated) => {
    sessionRef.current = updated;
    setSession(updated);
    setEvaluationRetryError("");
  };

  const retryEvaluation = async () => {
    if (!session?.id || isRetryingEvaluation) return;
    setEvaluationRetryError("");
    setIsRetryingEvaluation(true);
    try {
      const { data } = await interviewService.completeInterview(session.id);
      handleSessionUpdate(data);
    } catch (error) {
      setEvaluationRetryError(errorText(error));
    } finally {
      setIsRetryingEvaluation(false);
    }
  };

  const handleExitInterview = () => {
    sessionRef.current = null;
    setSession(null);
    const next = new URLSearchParams(searchParams);
    next.delete("session");
    setSearchParams(next, { replace: true });
  };

  let content;
  if (isLoading) {
    content = (
      <div className="pf-page">
        <Card hover={false} className="mx-auto max-w-xl p-6 text-center">
          <p className="pf-panel-title">Opening saved interview</p>
          <p className="pf-panel-copy">Loading its transcript and latest state.</p>
        </Card>
      </div>
    );
  } else if (loadError) {
    content = (
      <div className="pf-page">
        <Card hover={false} className="mx-auto max-w-xl p-6">
          <h1 className="pf-panel-title">Interview unavailable</h1>
          <p className="pf-panel-copy">{loadError}</p>
          <Button className="mt-5" onClick={handleExitInterview}>Return to interview practice</Button>
        </Card>
      </div>
    );
  } else if (session?.status === "completed") {
    content = (
      <InterviewResults
        session={session}
        onFinish={handleExitInterview}
        onRetry={retryEvaluation}
        isRetrying={isRetryingEvaluation}
        retryError={evaluationRetryError}
      />
    );
  } else if (session) {
    content = (
      <InterviewRoom
        session={session}
        onSessionUpdate={handleSessionUpdate}
        onExit={handleExitInterview}
      />
    );
  } else {
    content = <InterviewConfigurator onStartInterview={handleStartInterview} onOpenInterview={openSession} />;
  }

  return <ErrorBoundary>{content}</ErrorBoundary>;
}
