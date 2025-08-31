import React, {useEffect, useState} from 'react';
import {Link} from "react-router";
import ScoreCircle from "~/components/ScoreCircle";
import {usePuterStore} from "~/lib/puter";
import * as url from "node:url";

const ResumeCard = ({resume: {id, companyName, feedback, jobTitle, imagePath}}: { resume: Resume }) => {
    const {fs} = usePuterStore();
    const [imageUrl, setImageUrl] = useState('');
    useEffect(() => {
        const loadResume = async () => {
            const blob = await fs.read(imagePath)
            if (!blob) {
                return
            }
            let url = URL.createObjectURL(blob);
            setImageUrl(url);
            console.log(imageUrl)

        }
        loadResume()
    },[imagePath])
    return (
        <Link className="resume-card animate-in fade-in duration-1000" to={`/resume/${id}`}>
            <div className="resume-card-header">
                <div className="flex flex-col gap-2">
                    {companyName && <h2 className="!text-black font-bold break-words">{companyName}</h2>}
                    {jobTitle && <h3 className="text-lg break-words text-gray-500">{jobTitle}</h3>}
                    {!companyName && !jobTitle && (
                        <h2 className="!text-black font-bold">Resume</h2>
                    )}
                </div>
                <div className="flex-shrink-0">
                    <ScoreCircle score={feedback.overallScore}/>
                </div>
            </div>
            {imageUrl && <div className="gradient-border animate-in fade-in duration-1000">
           <div className="w-full h-full">
               <img src={imageUrl} alt="resume"
                    className="w-full h-[350px] max-sm:h-[250px] object-cover object-top"/>
           </div>
       </div>}
        </Link>
    );
};

export default ResumeCard;
