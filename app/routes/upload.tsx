import React, {type FormEvent, useState} from 'react';
import type {Route} from "../../.react-router/types/app/routes/+types/home";
import Navbar from "~/components/Navbar";
import FileUploader from "~/components/FileUploader";
import {usePuterStore} from "~/lib/puter";
import {useNavigate} from "react-router";
import {convertPdfToImage} from "~/lib/pdf2img";
import {generateUUID} from "~/lib/utils";
import {prepareInstructions} from "../../constants";

export function meta({}: Route.MetaArgs) {
    return [
        {title: "Resumind"},
        {name: "description", content: "Smart feedback for your dream job!"},
    ];
}

const Upload = () => {
        const {fs, ai, kv, isLoading, auth} = usePuterStore();
        const navigate = useNavigate();
        const [isProcessing, setIsProcessing] = useState(false);
        const [statusText, setStatusText] = useState("");
        const [file, setFile] = useState<File | null>(null);
        const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
            event.preventDefault();
            const formData = event.currentTarget.closest("form");
            if (!formData) {
                return;
            }
            const fromData = new FormData(formData);
            const companyName = fromData.get("company-name") as string;
            const jobTitle = fromData.get("job-title") as string;
            const jobDescription = fromData.get("job-description") as string;
            if (!file) {
                return;
            }
            handleAnalyze({companyName, jobTitle, jobDescription, file});
        }
        const handleAnalyze = async ({companyName, jobTitle, jobDescription, file}: {
            companyName: string,
            jobTitle: string,
            jobDescription: string,
            file: File
        }) => {
            setIsProcessing(true);
            setStatusText('Uploading the file...')
            const uploadedFile = await fs.upload([file])
            if (!uploadedFile) {
                return setStatusText('Failed to upload the file. Please try again.')
            }
            setStatusText('Converting to image...')
            const imageFile = await convertPdfToImage(file);
            if (!imageFile.file) {
                return setStatusText('Failed to convert PDF to image. Please try again.')
            }
            setStatusText("Uploading image...");
            const uploadedImage = await fs.upload([imageFile.file])

            if (!uploadedImage) {
                return setStatusText('Failed to upload the image. Please try again.')
            }
            setStatusText("Preparing data...");
            const uuid = generateUUID()
            const data = {
                id: uuid,
                companyName,
                jobTitle,
                jobDescription,
                resumePath: uploadedFile.path,
                imagePath: uploadedImage.path,
                feedback: ""
            }
            await kv.set(`resume:${uuid}`, JSON.stringify(data));
            setStatusText("Analyzing ...");
            const feedback = await ai.feedback(
                uploadedFile.path,
                prepareInstructions({jobTitle, jobDescription})
            )
            if (!feedback) {
                return setStatusText('Failed to analyze the resume. Please try again.')
            }
            const feedbackText = typeof feedback.message.content === "string" ? feedback.message.content : feedback.message.content[0].text
            data.feedback=JSON.parse(feedbackText)
            await kv.set(`resume:${uuid}`, JSON.stringify(data));
            setStatusText("Analysis complete!");
          navigate(`/resume/${uuid}`)
        }
        const handleFileSelect = (file: File | null) => {
            setFile(file)
        }


        return (
            <main className="bg-[url('/images/bg-main.svg')] bg-cover bg-center">
                <Navbar/>
                <section className="main-section">
                    <div className="page-heading py-16">
                        <h1>Smart feedback for your dream job</h1>
                        {isProcessing ? (
                            <>
                                <h2>{statusText}</h2>
                                <img src="/images/resume-scan.gif" className="w-full h-[400px] object-contain"/>
                            </>
                        ) : (
                            <h2>Drop your resume for an ATS score and improvement tips</h2>
                        )}
                        {!isProcessing && (
                            <form className="flex flex-col gap-4 mt-8" id="upload-form" onSubmit={handleSubmit}>
                                <div className="form-div">
                                    <label htmlFor="company-name">Company Name</label>
                                    <input id="company-name" name="company-name" type="text" placeholder="Company Name"/>

                                </div>
                                <div className="form-div">
                                    <label htmlFor="job-title">Job Title</label>
                                    <input id="job-title" name="job-title" type="text" placeholder="Job Title"/>
                                </div>
                                <div className="form-div">
                                    <label htmlFor="job-description">Job Description</label>
                                    <textarea rows={5} id="job-description" name="job-description"
                                              placeholder="Job Description"/>
                                </div>
                                <div className="form-div">
                                    <label htmlFor="uploader">Upload Resume</label>
                                    <FileUploader onFileSelect={handleFileSelect}/>
                                </div>
                                <button className="primary-button" type="submit">Analyze Resume</button>
                            </form>
                        )}

                    </div>
                </section>
            </main>
        );
    }
;

export default Upload;
