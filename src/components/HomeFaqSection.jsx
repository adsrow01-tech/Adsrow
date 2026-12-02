import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { advertiserFaqs } from "../lib/siteContent";

function HomeFaqSection() {
  const [openIndex, setOpenIndex] = useState(-1);
  const questionRefs = useRef([]);

  function handleQuestionKeyDown(event, index) {
    let nextIndex;
    if (event.key === "ArrowDown") nextIndex = (index + 1) % advertiserFaqs.length;
    else if (event.key === "ArrowUp") nextIndex = (index - 1 + advertiserFaqs.length) % advertiserFaqs.length;
    else if (event.key === "Home") nextIndex = 0;
    else if (event.key === "End") nextIndex = advertiserFaqs.length - 1;
    else return;

    event.preventDefault();
    questionRefs.current[nextIndex]?.focus();
  }

  return (
    <section className="home-faq-section" aria-labelledby="home-faq-title">
      <div className="home-faq-container">
        <p className="home-faq-eyebrow">HELP CENTRE</p>
        <h2 className="home-faq-title" id="home-faq-title">Questions, answered.</h2>
        <div className="home-faq-list">
          {advertiserFaqs.map(({ question, answer, contactType, linkLabel }, index) => {
            const isOpen = openIndex === index;
            const questionId = `home-advertiser-faq-question-${index}`;
            const answerId = `home-advertiser-faq-answer-${index}`;

            return (
              <article className={`home-faq-item${isOpen ? " is-open" : ""}`} key={question}>
                <h3 className="home-faq-heading">
                  <button
                    ref={(element) => { questionRefs.current[index] = element; }}
                    className="home-faq-question"
                    id={questionId}
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={answerId}
                    onClick={() => setOpenIndex(isOpen ? -1 : index)}
                    onKeyDown={(event) => handleQuestionKeyDown(event, index)}
                  >
                    <span>{question}</span>
                    <span className="home-faq-indicator" aria-hidden="true">{isOpen ? "−" : "+"}</span>
                  </button>
                </h3>
                <div
                  className="home-faq-panel"
                  id={answerId}
                  role="region"
                  aria-labelledby={questionId}
                  aria-hidden={!isOpen}
                  inert={!isOpen}
                >
                  <div className="home-faq-panel-inner">
                    <p className="home-faq-answer"><span className="home-faq-answer-copy">{answer}</span>
                      {contactType && (
                        <>
                          {" "}
                          <Link className="home-faq-contact-link" to={`/contact?type=${contactType}`}>
                            {linkLabel}
                          </Link>
                          .
                        </>
                      )}
                    </p>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export default HomeFaqSection;
