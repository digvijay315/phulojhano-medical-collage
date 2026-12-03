import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import PageHeader from "../components/PageHeader";
import api from "../api";

const departments = [
  "Anatomy",
  "Physiology",
  "Biochemistry",
  "Pathology",
  "Microbiology",
  "Pharmacology",
  "Forensic Medicine (FMT)",
  "Community Medicine (PSM)",
  "General Medicine",
  "General Surgery",
  "Obstetrics & Gynaecology",
  "Paediatrics",
  "Orthopaedics",
  "Ophthalmology (Eye)",
  "ENT",
  "Psychiatry",
  "Dentistry",
];

export default function About() {
  const { hash } = useLocation();

  const {
    data: affiliationDocs = [],
    isLoading: isLoadingAffiliation,
    isError: isErrorAffiliation,
  } = useQuery({
    queryKey: ["documents", "affiliation"],
    queryFn: async () => {
      const res = await api.get("/documents?category=affiliation&limit=100");
      return res.data?.items || [];
    },
  });

  useEffect(() => {
    if (hash === "#affiliation") {
      const el = document.getElementById("affiliation");
      if (el) {
        setTimeout(() => {
          el.scrollIntoView({ behavior: "smooth", block: "start" });
        }, 100);
      }
    }
  }, [hash]);

  return (
    <>
      <PageHeader
        eyebrow="About Us"
        title="About Dumka Medical College"
        subtitle="Phulo Jhano Medical College & Hospital, Dumka is a Government of Jharkhand medical institution providing undergraduate medical education and tertiary hospital care to the Santhal Pargana division."
      />

      <section className="mx-auto max-w-7xl px-4 py-14">
        <div className="grid gap-10 lg:grid-cols-2">
          <div>
            <h2 className="font-serif text-2xl font-semibold">The Institution</h2>
            <p className="mt-4 text-muted-foreground">
              The college was established to expand access to quality medical
              education in Jharkhand and to strengthen healthcare delivery in the
              Dumka region. It runs the MBBS programme with attached teaching
              hospital services, laboratories, a central library and residential
              facilities for students.
            </p>
            <p className="mt-4 text-muted-foreground">
              Teaching is delivered by professors, associate and assistant
              professors, tutors and resident doctors across pre-clinical,
              para-clinical and clinical departments. Students take part in
              supervised clinical postings, community medicine field visits and
              regular internal assessments.
            </p>
          </div>
          <div className="rounded-2xl border border-border bg-card p-6">
            <h2 className="font-serif text-2xl font-semibold">
              Facilities at a Glance
            </h2>
            <ul className="mt-4 grid gap-2 text-sm text-muted-foreground sm:grid-cols-2">
              {[
                "Teaching hospital with 24×7 emergency",
                "Central library",
                "Boys' and girls' hostels",
                "Cafeteria / mess",
                "Sports and gymnasium",
                "CAL lab and computer facility",
                "RT-PCR and diagnostic laboratories",
                "Lecture theatres and demonstration rooms",
              ].map((f) => (
                <li key={f} className="rounded-lg bg-secondary px-3 py-2">
                  {f}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="bg-secondary py-14">
        <div className="mx-auto max-w-7xl px-4">
          <h2 className="font-serif text-2xl font-semibold">Departments</h2>
          <div className="mt-6 flex flex-wrap gap-2">
            {departments.map((d) => (
              <span
                key={d}
                className="rounded-full border border-border bg-card px-4 py-2 text-sm"
              >
                {d}
              </span>
            ))}
          </div>
        </div>
      </section>

      <section id="affiliation" className="mx-auto max-w-7xl px-4 py-14 scroll-mt-28">
        <h2 className="font-serif text-2xl font-semibold">
          Affiliation &amp; Recognition
        </h2>
        <p className="mt-4 max-w-3xl text-muted-foreground">
          The college is run by the Government of Jharkhand, affiliated to the
          state health university and recognised for the MBBS course as per the
          National Medical Commission (NMC) norms. Faculty attendance is recorded
          through the NMC biometric attendance system.
        </p>
        <a
          href="https://dumcdd.nmcindia.ac.in/"
          target="_blank"
          rel="noreferrer"
          className="mt-6 inline-block rounded-lg bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
        >
          NMC Biometric Attendance Portal
        </a>

        <div className="mt-10">
          <h3 className="font-serif text-xl font-semibold text-foreground">
            Affiliation Documents
          </h3>

          {isLoadingAffiliation && (
            <p className="mt-4 text-sm text-muted-foreground">
              Loading affiliation documents...
            </p>
          )}
          {isErrorAffiliation && (
            <p className="mt-4 text-sm text-destructive">
              Error loading affiliation documents.
            </p>
          )}
          {!isLoadingAffiliation && !isErrorAffiliation && affiliationDocs.length === 0 && (
            <p className="mt-4 text-sm text-muted-foreground">
              No affiliation documents uploaded yet.
            </p>
          )}

          {!isLoadingAffiliation && affiliationDocs.length > 0 && (
            <ul className="mt-5 grid gap-4 sm:grid-cols-2">
              {affiliationDocs.map((doc) => (
                <li
                  key={doc._id}
                  className="flex items-center justify-between gap-4 rounded-xl border border-border bg-card p-5 shadow-xs transition-all hover:border-accent hover:shadow-md"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-secondary text-base">
                      📄
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-card-foreground flex items-center gap-2 flex-wrap">
                        <span className="break-words">Year: {doc.title}</span>
                        {doc.isNewFlash && (
                          <span className="px-2 py-0.5 bg-red-100 text-red-600 text-[10px] font-bold rounded-full animate-pulse">
                            NEW
                          </span>
                        )}
                      </p>
                      {doc.affiliatedBy && (
                        <p className="mt-1 text-xs font-medium text-accent-foreground">
                          Affiliation By: {doc.affiliatedBy}
                        </p>
                      )}
                      {doc.createdAt && (
                        <p className="mt-1 text-xs text-muted-foreground">
                          Published: {new Date(doc.createdAt).toLocaleDateString()}
                        </p>
                      )}
                    </div>
                  </div>
                  <a
                    href={doc.pdfUrl}
                    target="_blank"
                    rel="noreferrer"
                    download
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground shadow-xs transition-colors hover:bg-primary/90"
                  >
                    <svg
                      className="h-3.5 w-3.5"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={2}
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2M7 10l5 5m0 0l5-5m-5 5V3"
                      />
                    </svg>
                    Download
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </>
  );
}
